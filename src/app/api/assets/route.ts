import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { PropertyAsset } from "@/models/PropertyAsset";
import { Property } from "@/models/Property";

const assetSchema = z.object({
  propertyId: z.string().min(1),
  unitNumber: z.string().max(30).optional(),
  name: z.string().min(2).max(120),
  category: z.string().default("FURNITURE"),
  purchaseCost: z.coerce.number().min(0).optional(),
  condition: z.enum(["EXCELLENT", "GOOD", "FAIR", "NEEDS_REPAIR", "DISPOSED"]).default("GOOD"),
  warrantyExpiresAt: z.string().optional(),
  notes: z.string().max(500).optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session || !session.organizationId || session.role === "TENANT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  await connectDB();
  const items = await PropertyAsset.find({ organizationId: session.organizationId })
    .populate("propertyId", "name")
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

  const parsed = assetSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid asset data", details: parsed.error.flatten() }, { status: 400 });
  }

  await connectDB();
  const prop = await Property.findOne({ _id: parsed.data.propertyId, organizationId: session.organizationId }).lean();
  if (!prop) return NextResponse.json({ error: "Property not found" }, { status: 404 });

  const assetCode = `AST-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const asset = await PropertyAsset.create({
    organizationId: session.organizationId,
    propertyId: prop._id,
    unitNumber: parsed.data.unitNumber,
    assetCode,
    name: parsed.data.name,
    category: parsed.data.category,
    purchaseCost: parsed.data.purchaseCost,
    condition: parsed.data.condition,
    warrantyExpiresAt: parsed.data.warrantyExpiresAt ? new Date(parsed.data.warrantyExpiresAt) : undefined,
    notes: parsed.data.notes,
  });

  return NextResponse.json({ asset }, { status: 201 });
}
