import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Vendor } from "@/models/Vendor";

const vendorSchema = z.object({
  name: z.string().min(2).max(120),
  serviceCategory: z.string().min(2).max(60).default("MAINTENANCE"),
  phone: z.string().min(7).max(20),
  email: z.string().email().optional().or(z.literal("")),
  address: z.string().max(200).optional(),
  notes: z.string().max(500).optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session || !session.organizationId || session.role === "TENANT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  await connectDB();
  const items = await Vendor.find({ organizationId: session.organizationId })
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

  const parsed = vendorSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid vendor data", details: parsed.error.flatten() }, { status: 400 });
  }

  await connectDB();
  const vendor = await Vendor.create({
    organizationId: session.organizationId,
    name: parsed.data.name,
    serviceCategory: parsed.data.serviceCategory,
    phone: parsed.data.phone,
    email: parsed.data.email || undefined,
    address: parsed.data.address,
    notes: parsed.data.notes,
  });

  return NextResponse.json({ vendor }, { status: 201 });
}
