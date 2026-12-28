import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Tenant } from "@/models/Tenant";
import { Invoice } from "@/models/Invoice";
import { Payment } from "@/models/Payment";
import { TenantBusiness, BUSINESS_TYPES } from "@/models/TenantBusiness";

export const dynamic = "force-dynamic";

const businessSchema = z.object({
  businessName: z.string().min(2).max(140),
  businessType: z.enum(BUSINESS_TYPES).default("OTHER"),
  registrationNumber: z.string().max(60).optional(),
  panNumber: z.string().max(40).optional(),
  vatNumber: z.string().max(40).optional(),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().max(30).optional(),
  address: z.string().max(240).optional(),
  description: z.string().max(600).optional(),
  assignedTenantIds: z.array(z.string()).default([]),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();
  const [businesses, rentals] = await Promise.all([
    TenantBusiness.find({ userId: session.userId, status: "ACTIVE" })
      .sort({ createdAt: -1 })
      .lean(),
    Tenant.find({
      $or: [{ userId: session.userId }, { email: session.email.toLowerCase() }],
    })
      .populate("propertyId", "name city")
      .populate("organizationId", "name")
      .lean(),
  ]);

  const tenantIds = rentals.map((r) => r._id);
  const [invoices, payments] = await Promise.all([
    tenantIds.length > 0
      ? Invoice.find({
          tenantId: { $in: tenantIds },
          status: { $nin: ["DRAFT", "VOID"] },
        }).lean()
      : [],
    tenantIds.length > 0
      ? Payment.find({ tenantId: { $in: tenantIds } }).lean()
      : [],
  ]);

  const enriched = businesses.map((b) => {
    const idSet = new Set((b.assignedTenantIds || []).map((id) => String(id)));
    const bRentals = rentals.filter((r) => idSet.has(String(r._id)));
    const bInvoices = invoices.filter((i) => idSet.has(String(i.tenantId)));
    const bPayments = payments.filter((p) => idSet.has(String(p.tenantId)));

    const totalInvoiced = bInvoices.reduce((s, i) => s + Number(i.totalAmount || 0), 0);
    const totalPaid = bPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
    const totalOutstanding = bInvoices.reduce(
      (s, i) => s + Math.max(0, Number(i.totalAmount || 0) - Number(i.paidAmount || 0)),
      0
    );

    return {
      ...b,
      _id: String(b._id),
      assignedTenantIds: (b.assignedTenantIds || []).map((id) => String(id)),
      stats: {
        rentalsCount: bRentals.length,
        monthlyRent: bRentals.reduce((s, r) => s + Number(r.monthlyRent || 0), 0),
        totalInvoiced,
        totalPaid,
        totalOutstanding,
        depositsHeld: bRentals.reduce((s, r) => s + Number(r.securityDeposit || 0), 0),
      },
    };
  });

  return NextResponse.json(
    { businesses: enriched, rentals },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = businessSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid business details." }, { status: 400 });
  }

  await connectDB();
  // Verify every assigned rental belongs to this authenticated tenant user
  const myRentals = await Tenant.find({
    $or: [{ userId: session.userId }, { email: session.email.toLowerCase() }],
  })
    .select("_id")
    .lean();
  const allowedIds = new Set(myRentals.map((r) => String(r._id)));
  const safeAssigned = parsed.data.assignedTenantIds.filter((id) => allowedIds.has(id));

  const business = await TenantBusiness.create({
    userId: session.userId,
    businessName: parsed.data.businessName,
    businessType: parsed.data.businessType,
    registrationNumber: parsed.data.registrationNumber,
    panNumber: parsed.data.panNumber,
    vatNumber: parsed.data.vatNumber,
    email: parsed.data.email || undefined,
    phone: parsed.data.phone,
    address: parsed.data.address,
    description: parsed.data.description,
    assignedTenantIds: safeAssigned,
    status: "ACTIVE",
  });

  return NextResponse.json({ business }, { status: 201 });
}
