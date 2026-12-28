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
import { Organization } from "@/models/Organization";
import { MarketplaceListing } from "@/models/MarketplaceListing";
import { ListingInquiry } from "@/models/ListingInquiry";
import { ListingVisitRequest } from "@/models/ListingVisitRequest";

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
    orgDoc,
    newInquiries,
    pendingVisits,
    correctionListings,
    publishedListings,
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
    Organization.findById(orgId).select("name plan subscriptionStatus subscriptionEndsAt").lean(),
    ListingInquiry.countDocuments({ organizationId: orgId, status: "NEW" }),
    ListingVisitRequest.countDocuments({ organizationId: orgId, status: "PENDING" }),
    MarketplaceListing.countDocuments({
      organizationId: orgId,
      listingStatus: { $in: ["CORRECTION_REQUIRED", "REJECTED"] },
    }),
    MarketplaceListing.countDocuments({ organizationId: orgId, listingStatus: "PUBLISHED" }),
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

  const attention: Array<{ label: string; count: number; href: string; tone: "danger" | "warning" | "info" }> = [];
  if (overdueCount > 0) attention.push({ label: "Overdue rent invoices", count: overdueCount, href: "/dashboard/collections", tone: "danger" });
  if (pendingVerifications > 0) attention.push({ label: "Pending payment proofs", count: pendingVerifications, href: "/dashboard/payments/verifications", tone: "warning" });
  if (pendingMaintenance > 0) attention.push({ label: "Open maintenance requests", count: pendingMaintenance, href: "/dashboard/maintenance", tone: "warning" });
  if (newInquiries > 0) attention.push({ label: "New marketplace inquiries", count: newInquiries, href: "/dashboard/marketplace", tone: "info" });
  if (pendingVisits > 0) attention.push({ label: "Pending visit requests", count: pendingVisits, href: "/dashboard/marketplace", tone: "info" });
  if (correctionListings > 0) attention.push({ label: "Listings needing attention", count: correctionListings, href: "/dashboard/marketplace", tone: "danger" });

  return NextResponse.json(
    {
      profile: {
        ownerName: session.name,
        email: session.email,
        organizationName: orgDoc?.name || "Your Rental Business",
        plan: orgDoc?.plan || "FREE",
        subscriptionStatus: orgDoc?.subscriptionStatus || "ACTIVE",
        trialEndsAt: orgDoc?.subscriptionEndsAt || null,
      },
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
        newInquiries,
        pendingVisits,
        publishedListings,
        occupancyRate: totalUnits > 0 ? Number(((occupiedUnits / totalUnits) * 100).toFixed(1)) : 0,
      },
      attention,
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
