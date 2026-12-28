import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Tenant } from "@/models/Tenant";
import { Invoice } from "@/models/Invoice";
import { Payment } from "@/models/Payment";
import { RentalAgreement } from "@/models/RentalAgreement";
import { MaintenanceRequest } from "@/models/MaintenanceRequest";
import { PaymentVerification } from "@/models/PaymentVerification";
import { TenantBusiness } from "@/models/TenantBusiness";

export const dynamic = "force-dynamic";

/**
 * Multi-business & multi-rental Tenant API:
 * One tenant account can operate multiple businesses across multiple independent owners.
 * Optional query param: ?businessId=<id> | personal | all
 */
export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const businessFilter = (searchParams.get("businessId") || "all").trim();

  await connectDB();
  const [allRentals, businesses] = await Promise.all([
    Tenant.find({
      $or: [{ userId: session.userId }, { email: session.email.toLowerCase() }],
    })
      .populate("propertyId", "name address city")
      .populate("organizationId", "name")
      .sort({ createdAt: -1 })
      .lean(),
    TenantBusiness.find({ userId: session.userId, status: "ACTIVE" })
      .select("businessName businessType assignedTenantIds")
      .sort({ businessName: 1 })
      .lean(),
  ]);

  // Determine which rentals belong to the selected workspace
  const assignedToAnyBusiness = new Set<string>();
  const businessByTenantId = new Map<string, { _id: string; businessName: string }>();
  for (const b of businesses) {
    for (const tid of b.assignedTenantIds || []) {
      const k = String(tid);
      assignedToAnyBusiness.add(k);
      businessByTenantId.set(k, { _id: String(b._id), businessName: b.businessName });
    }
  }

  let rentals = allRentals;
  if (businessFilter === "personal") {
    rentals = allRentals.filter((r) => !assignedToAnyBusiness.has(String(r._id)));
  } else if (businessFilter && businessFilter !== "all") {
    const biz = businesses.find((b) => String(b._id) === businessFilter);
    if (biz) {
      const set = new Set((biz.assignedTenantIds || []).map((id) => String(id)));
      rentals = allRentals.filter((r) => set.has(String(r._id)));
    }
  }

  const tenantIds = rentals.map((r) => r._id);

  const [invoicesRaw, payments, agreements, maintenance, pendingVerifications] =
    await Promise.all([
      tenantIds.length > 0
        ? Invoice.find({
            tenantId: { $in: tenantIds },
            status: { $nin: ["DRAFT", "VOID"] },
          })
            .populate("propertyId", "name address city")
            .populate("organizationId", "name")
            .sort({ createdAt: -1 })
            .limit(150)
            .lean()
        : [],
      tenantIds.length > 0
        ? Payment.find({ tenantId: { $in: tenantIds } })
            .populate("invoiceId", "invoiceNumber billingMonth")
            .sort({ paidAt: -1 })
            .limit(150)
            .lean()
        : [],
      tenantIds.length > 0
        ? RentalAgreement.find({ tenantId: { $in: tenantIds } })
            .populate("propertyId", "name address city")
            .sort({ createdAt: -1 })
            .lean()
        : [],
      tenantIds.length > 0
        ? MaintenanceRequest.find({ tenantId: { $in: tenantIds } })
            .populate("propertyId", "name")
            .sort({ createdAt: -1 })
            .limit(50)
            .lean()
        : [],
      tenantIds.length > 0
        ? PaymentVerification.countDocuments({
            tenantId: { $in: tenantIds },
            status: "PENDING_VERIFICATION",
          })
        : 0,
    ]);

  const invoices = invoicesRaw.map((inv) => ({
    ...inv,
    business: businessByTenantId.get(String(inv.tenantId)) || null,
  }));

  const totalInvoiced = invoices.reduce((s, inv) => s + Number(inv.totalAmount || 0), 0);
  const totalPaid = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const totalOutstanding = invoices.reduce(
    (sum, inv) => sum + Math.max(0, Number(inv.totalAmount || 0) - Number(inv.paidAmount || 0)),
    0
  );
  const overdueAmount = invoices
    .filter((inv) => inv.status === "OVERDUE")
    .reduce(
      (sum, inv) => sum + Math.max(0, Number(inv.totalAmount || 0) - Number(inv.paidAmount || 0)),
      0
    );

  return NextResponse.json(
    {
      user: { name: session.name, email: session.email, role: session.role },
      activeBusinessId: businessFilter,
      businesses: businesses.map((b) => ({
        _id: String(b._id),
        businessName: b.businessName,
        businessType: b.businessType,
        rentalsCount: (b.assignedTenantIds || []).length,
      })),
      rentals: rentals.map((r) => ({
        ...r,
        business: businessByTenantId.get(String(r._id)) || null,
      })),
      invoices,
      payments,
      agreements,
      maintenance,
      summary: {
        totalBusinesses: businesses.length,
        totalRentals: rentals.length,
        totalMonthlyRent: rentals.reduce((s, r) => s + Number(r.monthlyRent || 0), 0),
        totalInvoiced: Number(totalInvoiced.toFixed(2)),
        totalPaid: Number(totalPaid.toFixed(2)),
        totalOutstanding: Number(totalOutstanding.toFixed(2)),
        overdueAmount: Number(overdueAmount.toFixed(2)),
        totalDeposits: rentals.reduce((s, r) => s + Number(r.securityDeposit || 0), 0),
        pendingVerifications,
        openMaintenance: maintenance.filter((m) => ["OPEN", "IN_PROGRESS"].includes(m.status)).length,
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
