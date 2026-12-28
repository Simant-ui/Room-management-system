import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { Tenant } from "@/models/Tenant";
import { TenantBusiness } from "@/models/TenantBusiness";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json();
  await connectDB();

  const business = await TenantBusiness.findOne({ _id: id, userId: session.userId });
  if (!business) {
    return NextResponse.json({ error: "Business not found" }, { status: 404 });
  }

  const editable = [
    "businessName",
    "businessType",
    "registrationNumber",
    "panNumber",
    "vatNumber",
    "email",
    "phone",
    "address",
    "description",
    "status",
  ] as const;

  for (const key of editable) {
    if (body[key] !== undefined) {
      (business as unknown as Record<string, unknown>)[key] = body[key];
    }
  }

  if (Array.isArray(body.assignedTenantIds)) {
    const myRentals = await Tenant.find({
      $or: [{ userId: session.userId }, { email: session.email.toLowerCase() }],
    })
      .select("_id")
      .lean();
    const allowedIds = new Set(myRentals.map((r) => String(r._id)));
    business.assignedTenantIds = body.assignedTenantIds.filter((tid: string) => allowedIds.has(String(tid)));
  }

  await business.save();
  return NextResponse.json({ business });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  await connectDB();
  const doc = await TenantBusiness.findOneAndUpdate(
    { _id: id, userId: session.userId },
    { $set: { status: "ARCHIVED" } },
    { new: true }
  );
  if (!doc) return NextResponse.json({ error: "Business not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
