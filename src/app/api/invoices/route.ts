import mongoose from "mongoose";
import { NextResponse } from "next/server";
import crypto from "crypto";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { Invoice } from "@/models/Invoice";
import { Tenant } from "@/models/Tenant";
import { AuditLog } from "@/models/AuditLog";
import { calculateElectricityCharge, getCurrentBillingPeriod } from "@/lib/billing";
import { recordInvoiceJournal } from "@/services/accounting";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 25)));
  const status = searchParams.get("status");
  const propertyId = searchParams.get("propertyId");
  const q = (searchParams.get("q") || "").trim();
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = { organizationId: session.organizationId };
  if (status && ["DRAFT", "UNPAID", "PARTIAL", "PAID", "OVERDUE", "VOID"].includes(status)) {
    filter.status = status;
  }
  if (propertyId && mongoose.Types.ObjectId.isValid(propertyId)) {
    filter.propertyId = propertyId;
  }
  if (q) {
    const regex = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    filter.$or = [{ invoiceNumber: regex }, { billingMonth: regex }];
  }

  await connectDB();
  const orgObjId = new mongoose.Types.ObjectId(session.organizationId);

  const [items, total, summaryAgg] = await Promise.all([
    Invoice.find(filter)
      .populate("tenantId", "fullName unitNumber phone email")
      .populate("propertyId", "name city")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Invoice.countDocuments(filter),
    Invoice.aggregate([
      { $match: { organizationId: orgObjId } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          totalAmount: { $sum: "$totalAmount" },
          paidAmount: { $sum: "$paidAmount" },
        },
      },
    ]),
  ]);

  let totalInvoices = 0;
  let totalInvoiced = 0;
  let totalCollected = 0;
  let overdueAmount = 0;
  const counts: Record<string, number> = {};
  for (const row of summaryAgg) {
    counts[row._id] = row.count;
    totalInvoices += row.count;
    if (row._id !== "VOID" && row._id !== "DRAFT") {
      totalInvoiced += row.totalAmount;
      totalCollected += row.paidAmount;
    }
    if (row._id === "OVERDUE") {
      overdueAmount += Math.max(0, row.totalAmount - row.paidAmount);
    }
  }

  return NextResponse.json({
    items,
    total,
    page,
    limit,
    summary: {
      totalInvoices,
      totalInvoiced: Number(totalInvoiced.toFixed(2)),
      totalCollected: Number(totalCollected.toFixed(2)),
      outstandingAmount: Number(Math.max(0, totalInvoiced - totalCollected).toFixed(2)),
      overdueAmount: Number(overdueAmount.toFixed(2)),
      counts,
    },
  });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId || session.role === "TENANT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await connectDB();
  const dbSession = await mongoose.startSession();
  try {
    const body = await req.json();
    const isDraft = Boolean(body.isDraft);
    const billingMonth: string = body.billingMonth || getCurrentBillingPeriod().label;
    const tenant = await Tenant.findOne({
      _id: body.tenantId,
      organizationId: session.organizationId,
    });
    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found in your organization." }, { status: 404 });
    }

    const idempotencyKey = `${session.organizationId}:${tenant._id}:${billingMonth}`;
    const existing = await Invoice.findOne({ idempotencyKey }).lean();
    if (existing) {
      return NextResponse.json(
        { invoice: existing, duplicate: true, error: `Invoice already exists for ${billingMonth}.` },
        { status: 409 }
      );
    }

    // Server-side authoritative recalculation (never trust client totals)
    const rentAmount = Math.max(0, Number(body.rentAmount ?? tenant.monthlyRent));
    const prevReading = Math.max(0, Number(body.electricityPrevious ?? tenant.lastMeterReading ?? 0));
    const currReading = Math.max(0, Number(body.electricityCurrent ?? prevReading));
    const elecRate = Math.max(0, Number(body.electricityRate ?? tenant.electricityRatePerUnit));
    const elec = calculateElectricityCharge(prevReading, currReading, elecRate);

    const waterAmount = Math.max(0, Number(body.waterAmount ?? 0));
    const internetAmount = Math.max(0, Number(body.internetAmount ?? 0));
    const garbageAmount = Math.max(0, Number(body.garbageAmount ?? 0));
    const parkingAmount = Math.max(0, Number(body.parkingAmount ?? 0));
    const maintenanceAmount = Math.max(0, Number(body.maintenanceAmount ?? 0));
    const lateFeeAmount = Math.max(0, Number(body.lateFeeAmount ?? 0));
    const discountAmount = Math.max(0, Number(body.discountAmount ?? 0));

    const customItems = Array.isArray(body.customItems)
      ? body.customItems
          .filter((i: { description?: string }) => i?.description?.trim())
          .map((i: { description: string; quantity?: number; rate?: number }) => {
            const quantity = Math.max(0, Number(i.quantity ?? 1));
            const rate = Math.max(0, Number(i.rate ?? 0));
            return {
              description: String(i.description).trim(),
              quantity,
              rate,
              amount: Number((quantity * rate).toFixed(2)),
            };
          })
      : [];
    const customTotal = customItems.reduce((s: number, i: { amount: number }) => s + i.amount, 0);

    // Fetch previous unpaid balance for display ONLY (never posted again as revenue!)
    const prevInvoices = await Invoice.find({
      organizationId: session.organizationId,
      tenantId: tenant._id,
      status: { $in: ["UNPAID", "PARTIAL", "OVERDUE"] },
    })
      .select("totalAmount paidAmount")
      .lean();
    const previousBalance = Number(
      prevInvoices.reduce((s, inv) => s + Math.max(0, inv.totalAmount - inv.paidAmount), 0).toFixed(2)
    );

    const subtotal = Number(
      (
        rentAmount +
        elec.amount +
        waterAmount +
        internetAmount +
        garbageAmount +
        parkingAmount +
        maintenanceAmount +
        customTotal +
        lateFeeAmount
      ).toFixed(2)
    );
    const totalAmount = Number(Math.max(0, subtotal - discountAmount).toFixed(2));
    const invoiceNumber = `INV-${billingMonth.replace("-", "")}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

    let createdInvoice;
    await dbSession.withTransaction(async () => {
      const [inv] = await Invoice.create(
        [
          {
            organizationId: session.organizationId,
            propertyId: tenant.propertyId,
            tenantId: tenant._id,
            invoiceNumber,
            billingMonth,
            calendarType: body.calendarType === "BS" ? "BS" : "AD",
            invoiceDate: body.invoiceDate ? new Date(body.invoiceDate) : new Date(),
            dueDate: body.dueDate ? new Date(body.dueDate) : new Date(Date.now() + 7 * 86400000),
            rentAmount,
            electricityPrevious: prevReading,
            electricityCurrent: currReading,
            electricityRate: elecRate,
            electricityUnits: elec.units,
            electricityAmount: elec.amount,
            waterAmount,
            internetAmount,
            garbageAmount,
            parkingAmount,
            maintenanceAmount,
            lateFeeAmount,
            discountAmount,
            discountReason: body.discountReason,
            customItems,
            previousBalance,
            subtotal,
            totalAmount,
            notes: body.notes,
            status: isDraft ? "DRAFT" : "UNPAID",
            idempotencyKey,
          },
        ],
        { session: dbSession }
      );
      createdInvoice = inv;

      if (!isDraft) {
        if (currReading > tenant.lastMeterReading) {
          tenant.lastMeterReading = currReading;
          await tenant.save({ session: dbSession });
        }

        // Only post balanced accrual journal for CURRENT invoice amount (never previousBalance!)
        await recordInvoiceJournal({
          organizationId: session.organizationId!,
          invoiceId: String(inv._id),
          invoiceNumber,
          totalAmount,
          session: dbSession,
        });
      }

      await AuditLog.create(
        [
          {
            organizationId: session.organizationId,
            actorId: session.userId,
            actorEmail: session.email,
            action: isDraft ? "INVOICE_DRAFT_SAVED" : "INVOICE_POSTED",
            resource: "Invoice",
            resourceId: String(inv._id),
            metadata: { invoiceNumber, billingMonth, totalAmount },
          },
        ],
        { session: dbSession }
      );
    });

    return NextResponse.json({ invoice: createdInvoice }, { status: 201 });
  } catch (err) {
    console.error("[Invoices POST]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create invoice" },
      { status: 500 }
    );
  } finally {
    await dbSession.endSession();
  }
}
