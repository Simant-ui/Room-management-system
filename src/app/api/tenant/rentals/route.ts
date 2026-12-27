import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Tenant } from "@/models/Tenant";
import { Invoice } from "@/models/Invoice";
import { RentalAgreement } from "@/models/RentalAgreement";

export const dynamic = "force-dynamic";

/**
 * Multi-rental Tenant API:
 * A single tenant account can hold rentals under MULTIPLE independent owners/organizations.
 * Strict isolation: returns only tenant records matching the authenticated user's email or userId.
 */
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();
  const rentals = await Tenant.find({
    $or: [{ userId: session.userId }, { email: session.email.toLowerCase() }],
  })
    .populate("propertyId", "name address city")
    .populate("organizationId", "name")
    .sort({ createdAt: -1 })
    .lean();

  const tenantIds = rentals.map((r) => r._id);
  const [invoices, agreements] = await Promise.all([
    tenantIds.length > 0
      ? Invoice.find({ tenantId: { $in: tenantIds } })
          .populate("propertyId", "name")
          .sort({ createdAt: -1 })
          .limit(50)
          .lean()
      : [],
    tenantIds.length > 0
      ? RentalAgreement.find({ tenantId: { $in: tenantIds } })
          .populate("propertyId", "name")
          .sort({ createdAt: -1 })
          .lean()
      : [],
  ]);

  const totalOutstanding = invoices.reduce(
    (sum, inv) => sum + Math.max(0, inv.totalAmount - inv.paidAmount),
    0
  );

  return NextResponse.json(
    {
      user: { name: session.name, email: session.email, role: session.role },
      rentals,
      invoices,
      agreements,
      summary: {
        totalRentals: rentals.length,
        totalMonthlyRent: rentals.reduce((s, r) => s + r.monthlyRent, 0),
        totalOutstanding: Number(totalOutstanding.toFixed(2)),
        totalDeposits: rentals.reduce((s, r) => s + r.securityDeposit, 0),
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
