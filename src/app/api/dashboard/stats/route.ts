import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Property } from "@/models/Property";
import { Tenant } from "@/models/Tenant";
import { Invoice } from "@/models/Invoice";
import { Payment } from "@/models/Payment";
import { Expense } from "@/models/Expense";
import { MaintenanceRequest } from "@/models/MaintenanceRequest";
import { PaymentVerification } from "@/models/PaymentVerification";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId || session.role === "TENANT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await connectDB();
  const orgId = new mongoose.Types.ObjectId(session.organizationId);
  const { searchParams } = new URL(req.url);
  const propertyIdParam = searchParams.get("propertyId");
  const propFilter =
    propertyIdParam && mongoose.Types.ObjectId.isValid(propertyIdParam)
      ? { propertyId: new mongoose.Types.ObjectId(propertyIdParam) }
      : {};
  const propertyDocFilter =
    propertyIdParam && mongoose.Types.ObjectId.isValid(propertyIdParam)
      ? { _id: new mongoose.Types.ObjectId(propertyIdParam) }
      : {};

  const [
    propertyCount,
    tenantAgg,
    invoiceAgg,
    overdueCount,
    paymentTotalAgg,
    expenseTotalAgg,
    pendingVerifications,
    pendingMaintenance,
    recentPayments,
    propertyAgg,
    propertiesList,
  ] = await Promise.all([
    Property.countDocuments({ organizationId: orgId, ...propertyDocFilter }),
    Tenant.aggregate([
      { $match: { organizationId: orgId, status: "ACTIVE", ...propFilter } },
      {
        $group: {
          _id: null,
          activeTenants: { $sum: 1 },
          expectedRent: { $sum: "$monthlyRent" },
          depositsHeld: { $sum: "$securityDeposit" },
        },
      },
    ]),
    Invoice.aggregate([
      { $match: { organizationId: orgId, status: { $ne: "VOID" }, ...propFilter } },
      {
        $group: {
          _id: null,
          totalBilled: { $sum: "$totalAmount" },
          totalPaid: { $sum: "$paidAmount" },
        },
      },
    ]),
    Invoice.countDocuments({ organizationId: orgId, status: "OVERDUE", ...propFilter }),
    Payment.aggregate([
      { $match: { organizationId: orgId } },
      { $group: { _id: null, collected: { $sum: "$amount" } } },
    ]),
    Expense.aggregate([
      { $match: { organizationId: orgId, status: "APPROVED", ...propFilter } },
      { $group: { _id: null, totalExpenses: { $sum: "$amount" } } },
    ]),
    PaymentVerification.countDocuments({ organizationId: orgId, status: "PENDING_VERIFICATION", ...propFilter }),
    MaintenanceRequest.countDocuments({ organizationId: orgId, status: { $in: ["OPEN", "IN_PROGRESS"] }, ...propFilter }),
    Payment.find({ organizationId: orgId })
      .populate("tenantId", "fullName unitNumber")
      .sort({ paidAt: -1 })
      .limit(5)
      .lean(),
    Property.aggregate([
      { $match: { organizationId: orgId, ...propertyDocFilter } },
      {
        $group: {
          _id: null,
          totalUnits: { $sum: "$totalUnits" },
          occupiedUnits: { $sum: "$occupiedUnits" },
        },
      },
    ]),
    Property.find({ organizationId: orgId }).select("name").sort({ name: 1 }).lean(),
  ]);

  const totalUnits = propertyAgg[0]?.totalUnits ?? 0;
  const occupiedUnits = propertyAgg[0]?.occupiedUnits ?? 0;
  const vacantUnits = Math.max(0, totalUnits - occupiedUnits);
  const expectedRent = tenantAgg[0]?.expectedRent ?? 0;
  const collectedRent = paymentTotalAgg[0]?.collected ?? 0;
  const totalExpenses = expenseTotalAgg[0]?.totalExpenses ?? 0;
  const totalBilled = invoiceAgg[0]?.totalBilled ?? 0;
  const totalPaid = invoiceAgg[0]?.totalPaid ?? 0;
  const outstandingRent = Math.max(0, totalBilled - totalPaid);

  return NextResponse.json(
    {
      kpis: {
        properties: propertyCount,
        totalUnits,
        occupiedUnits,
        vacantUnits,
        activeTenants: tenantAgg[0]?.activeTenants ?? 0,
        expectedRent,
        collectedRent,
        outstandingRent,
        overdueInvoices: overdueCount,
        totalExpenses,
        netRentalIncome: collectedRent - totalExpenses,
        depositsHeld: tenantAgg[0]?.depositsHeld ?? 0,
        pendingVerifications,
        pendingMaintenance,
        occupancyRate: totalUnits > 0 ? Number(((occupiedUnits / totalUnits) * 100).toFixed(1)) : 0,
      },
      recentPayments,
      propertiesList,
      chart: [
        { name: "Expected", amount: expectedRent },
        { name: "Collected", amount: collectedRent },
        { name: "Outstanding", amount: outstandingRent },
        { name: "Expenses", amount: totalExpenses },
      ],
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
