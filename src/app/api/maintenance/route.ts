import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { MaintenanceRequest } from "@/models/MaintenanceRequest";
import { Property } from "@/models/Property";

const createSchema = z.object({
  propertyId: z.string().min(1),
  tenantId: z.string().optional(),
  title: z.string().min(2).max(140),
  description: z.string().min(2).max(1000),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
  estimatedCost: z.coerce.number().min(0).optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session || !session.organizationId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();
  const items = await MaintenanceRequest.find({ organizationId: session.organizationId })
    .populate("propertyId", "name")
    .populate("tenantId", "fullName unitNumber")
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = createSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid maintenance request", details: parsed.error.flatten() }, { status: 400 });
  }

  await connectDB();
  const prop = await Property.findOne({ _id: parsed.data.propertyId, organizationId: session.organizationId }).lean();
  if (!prop) {
    return NextResponse.json({ error: "Property not found" }, { status: 404 });
  }

  const item = await MaintenanceRequest.create({
    organizationId: session.organizationId,
    propertyId: parsed.data.propertyId,
    tenantId: parsed.data.tenantId || undefined,
    title: parsed.data.title,
    description: parsed.data.description,
    priority: parsed.data.priority,
    estimatedCost: parsed.data.estimatedCost,
    status: "OPEN",
  });

  return NextResponse.json({ item }, { status: 201 });
}
