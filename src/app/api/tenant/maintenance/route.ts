import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Tenant } from "@/models/Tenant";
import { MaintenanceRequest } from "@/models/MaintenanceRequest";

const createSchema = z.object({
  tenantId: z.string().min(1),
  title: z.string().min(3).max(140),
  description: z.string().min(5).max(1500),
  category: z
    .enum(["PLUMBING", "ELECTRICAL", "STRUCTURAL", "CLEANING", "APPLIANCE", "OTHER"])
    .default("OTHER"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = createSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Please complete all required fields." }, { status: 400 });
  }

  await connectDB();
  const rental = await Tenant.findOne({
    _id: parsed.data.tenantId,
    $or: [{ userId: session.userId }, { email: session.email.toLowerCase() }],
  }).lean();

  if (!rental) {
    return NextResponse.json({ error: "Rental record not found." }, { status: 404 });
  }

  const item = await MaintenanceRequest.create({
    organizationId: rental.organizationId,
    propertyId: rental.propertyId,
    tenantId: rental._id,
    title: parsed.data.title,
    description: parsed.data.description,
    category: parsed.data.category,
    priority: parsed.data.priority,
    status: "OPEN",
  });

  return NextResponse.json({ item }, { status: 201 });
}
