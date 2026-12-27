import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { RentalUnit } from "@/models/RentalUnit";
import { Property } from "@/models/Property";

const unitSchema = z.object({
  propertyId: z.string().min(1),
  buildingName: z.string().max(80).default("Main Building"),
  floorNumber: z.coerce.number().int().min(-2).max(100).default(1),
  unitNumber: z.string().min(1).max(30),
  type: z.enum(["ROOM", "FLAT", "APARTMENT", "SHOP", "OFFICE", "HOSTEL_BED"]).default("ROOM"),
  monthlyRent: z.coerce.number().min(0),
  occupancyStatus: z
    .enum(["OCCUPIED", "VACANT", "RESERVED", "UNDER_MAINTENANCE", "INACTIVE"])
    .default("VACANT"),
  notes: z.string().max(500).optional(),
});

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId || session.role === "TENANT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const propertyId = searchParams.get("propertyId");
  const filter: Record<string, unknown> = { organizationId: session.organizationId };
  if (propertyId) filter.propertyId = propertyId;

  await connectDB();
  const items = await RentalUnit.find(filter)
    .populate("propertyId", "name")
    .populate("currentTenantId", "fullName phone monthlyRent")
    .sort({ floorNumber: 1, unitNumber: 1 })
    .lean();

  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId || !["OWNER", "MANAGER"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = unitSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid unit data", details: parsed.error.flatten() }, { status: 400 });
  }

  await connectDB();
  const property = await Property.findOne({
    _id: parsed.data.propertyId,
    organizationId: session.organizationId,
  });
  if (!property) {
    return NextResponse.json({ error: "Property not found" }, { status: 404 });
  }

  try {
    const unit = await RentalUnit.create({
      ...parsed.data,
      organizationId: session.organizationId,
    });
    return NextResponse.json({ unit }, { status: 201 });
  } catch (err) {
    console.error("[Units POST]", err);
    return NextResponse.json({ error: "Unit number already exists in this property" }, { status: 409 });
  }
}
