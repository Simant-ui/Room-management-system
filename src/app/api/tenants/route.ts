import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { Tenant } from "@/models/Tenant";
import { Property } from "@/models/Property";
import { tenantSchema } from "@/lib/billing";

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
    Tenant.find({ organizationId: session.organizationId })
      .populate("propertyId", "name address city")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Tenant.countDocuments({ organizationId: session.organizationId }),
  ]);

  return NextResponse.json({ items, total, page, limit });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId || session.role === "TENANT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = tenantSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid tenant data", details: parsed.error.flatten() }, { status: 400 });
    }

    await connectDB();
    const property = await Property.findOne({
      _id: parsed.data.propertyId,
      organizationId: session.organizationId,
    });
    if (!property) {
      return NextResponse.json({ error: "Property not found in organization" }, { status: 404 });
    }

    const tenant = await Tenant.create({
      organizationId: session.organizationId,
      propertyId: property._id,
      fullName: parsed.data.fullName,
      email: parsed.data.email || undefined,
      phone: parsed.data.phone,
      unitNumber: parsed.data.unitNumber,
      monthlyRent: parsed.data.monthlyRent,
      securityDeposit: parsed.data.securityDeposit,
      electricityRatePerUnit: parsed.data.electricityRatePerUnit,
      leaseStart: parsed.data.leaseStart ? new Date(parsed.data.leaseStart) : new Date(),
      leaseEnd: parsed.data.leaseEnd ? new Date(parsed.data.leaseEnd) : undefined,
    });

    await Property.updateOne({ _id: property._id }, { $inc: { occupiedUnits: 1 } });

    return NextResponse.json({ tenant }, { status: 201 });
  } catch (err) {
    console.error("[Tenants POST]", err);
    return NextResponse.json({ error: "Failed to create tenant" }, { status: 500 });
  }
}
