import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { RentalAgreement } from "@/models/RentalAgreement";
import { Tenant } from "@/models/Tenant";
import { AuditLog } from "@/models/AuditLog";

const agreementSchema = z.object({
  tenantId: z.string().min(1),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  monthlyRent: z.coerce.number().min(0),
  securityDeposit: z.coerce.number().min(0).default(0),
  paymentDueDay: z.coerce.number().int().min(1).max(28).default(5),
  noticePeriodDays: z.coerce.number().int().min(0).default(30),
  annualIncrementPercent: z.coerce.number().min(0).max(100).default(5),
  language: z.enum(["EN", "NE"]).default("EN"),
  terms: z.string().max(5000).optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session || !session.organizationId || session.role === "TENANT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await connectDB();
  const items = await RentalAgreement.find({ organizationId: session.organizationId })
    .populate("tenantId", "fullName phone unitNumber")
    .populate("propertyId", "name address")
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId || !["OWNER", "MANAGER"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = agreementSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid agreement data", details: parsed.error.flatten() }, { status: 400 });
  }

  await connectDB();
  const tenant = await Tenant.findOne({
    _id: parsed.data.tenantId,
    organizationId: session.organizationId,
  }).lean();

  if (!tenant) {
    return NextResponse.json({ error: "Tenant not found in organization" }, { status: 404 });
  }

  // Prevent overlapping active agreements for the same rental unit
  const overlap = await RentalAgreement.exists({
    organizationId: session.organizationId,
    propertyId: tenant.propertyId,
    unitNumber: tenant.unitNumber,
    status: "ACTIVE",
  });
  if (overlap) {
    return NextResponse.json(
      { error: `Unit ${tenant.unitNumber} already has an active rental agreement. Terminate or renew it first.` },
      { status: 409 }
    );
  }

  const agreementNumber = `AGR-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
  const agreement = await RentalAgreement.create({
    organizationId: session.organizationId,
    propertyId: tenant.propertyId,
    unitNumber: tenant.unitNumber,
    tenantId: tenant._id,
    agreementNumber,
    language: parsed.data.language,
    startDate: new Date(parsed.data.startDate),
    endDate: new Date(parsed.data.endDate),
    monthlyRent: parsed.data.monthlyRent,
    securityDeposit: parsed.data.securityDeposit,
    paymentDueDay: parsed.data.paymentDueDay,
    noticePeriodDays: parsed.data.noticePeriodDays,
    annualIncrementPercent: parsed.data.annualIncrementPercent,
    terms: parsed.data.terms,
    createdBy: session.userId,
  });

  await AuditLog.create({
    organizationId: session.organizationId,
    actorId: session.userId,
    actorEmail: session.email,
    action: "AGREEMENT_CREATED",
    resource: "RentalAgreement",
    resourceId: String(agreement._id),
    metadata: { agreementNumber, unitNumber: tenant.unitNumber },
  });

  return NextResponse.json({ agreement }, { status: 201 });
}
