import mongoose from "mongoose";
import crypto from "crypto";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { Invoice } from "@/models/Invoice";
import { Payment } from "@/models/Payment";
import { paymentSchema } from "@/lib/billing";
import { recordPaymentJournal } from "@/services/accounting";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || 20)));
  const skip = (page - 1) * limit;

  await connectDB();
  const [items, total] = await Promise.all([
    Payment.find({ organizationId: session.organizationId })
      .populate("invoiceId", "invoiceNumber billingMonth")
      .populate("tenantId", "fullName unitNumber")
      .sort({ paidAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Payment.countDocuments({ organizationId: session.organizationId }),
  ]);

  return NextResponse.json({ items, total, page, limit });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId || session.role === "TENANT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = paymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payment data", details: parsed.error.flatten() }, { status: 400 });
  }

  await connectDB();
  const dbSession = await mongoose.startSession();
  try {
    let createdPayment;
    await dbSession.withTransaction(async () => {
      const invoice = await Invoice.findOne({
        _id: parsed.data.invoiceId,
        organizationId: session.organizationId,
      }).session(dbSession);

      if (!invoice) {
        throw new Error("Invoice not found");
      }

      const receiptNumber = `RCP-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
      const [payment] = await Payment.create(
        [
          {
            organizationId: session.organizationId,
            invoiceId: invoice._id,
            tenantId: invoice.tenantId,
            receiptNumber,
            amount: parsed.data.amount,
            method: parsed.data.method,
            reference: parsed.data.reference,
            notes: parsed.data.notes,
            recordedBy: session.userId,
          },
        ],
        { session: dbSession }
      );
      createdPayment = payment;

      invoice.paidAmount = Number((invoice.paidAmount + parsed.data.amount).toFixed(2));
      invoice.status = invoice.paidAmount >= invoice.totalAmount ? "PAID" : "PARTIAL";
      await invoice.save({ session: dbSession });

      await recordPaymentJournal({
        organizationId: session.organizationId!,
        paymentId: String(payment._id),
        receiptNumber,
        amount: parsed.data.amount,
        method: parsed.data.method,
        session: dbSession,
      });
    });

    return NextResponse.json({ payment: createdPayment }, { status: 201 });
  } catch (err) {
    console.error("[Payments POST]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to record payment" },
      { status: 500 }
    );
  } finally {
    await dbSession.endSession();
  }
}
