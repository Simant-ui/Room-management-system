import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, hashPassword } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { Property } from "@/models/Property";
import { PropertyAssignment } from "@/models/PropertyAssignment";
import { AuditLog } from "@/models/AuditLog";

const inviteSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().max(20).optional(),
  password: z.string().min(8).max(128),
  propertyId: z.string().min(1),
  role: z.enum(["CO_OWNER", "MANAGER", "ACCOUNTANT", "COLLECTION_OFFICER", "MAINTENANCE_STAFF", "RECEPTIONIST"]),
  permissions: z.array(z.string()).default(["VIEW"]),
});

export async function GET() {
  const session = await getSession();
  if (!session || !session.organizationId || !["OWNER", "MANAGER"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await connectDB();
  const assignments = await PropertyAssignment.find({ organizationId: session.organizationId })
    .populate("userId", "name email phone role isActive")
    .populate("propertyId", "name city")
    .sort({ createdAt: -1 })
    .lean();

  return NextResponse.json({ items: assignments });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId || session.role !== "OWNER") {
    return NextResponse.json({ error: "Only Property Owners can assign staff & managers" }, { status: 403 });
  }

  const parsed = inviteSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid staff data", details: parsed.error.flatten() }, { status: 400 });
  }

  await connectDB();
  const property = await Property.findOne({
    _id: parsed.data.propertyId,
    organizationId: session.organizationId,
  }).lean();
  if (!property) {
    return NextResponse.json({ error: "Property not found in organization" }, { status: 404 });
  }

  let user = await User.findOne({ email: parsed.data.email.toLowerCase() });
  if (!user) {
    const passwordHash = await hashPassword(parsed.data.password);
    user = await User.create({
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      phone: parsed.data.phone,
      passwordHash,
      role: parsed.data.role === "CO_OWNER" ? "OWNER" : "MANAGER",
      organizationId: session.organizationId,
      isActive: true,
    });
  }

  const assignment = await PropertyAssignment.findOneAndUpdate(
    { organizationId: session.organizationId, propertyId: property._id, userId: user._id },
    {
      $set: {
        role: parsed.data.role,
        permissions: parsed.data.permissions,
        status: "ACTIVE",
        assignedBy: session.userId,
      },
    },
    { upsert: true, new: true }
  );

  await AuditLog.create({
    organizationId: session.organizationId,
    actorId: session.userId,
    actorEmail: session.email,
    action: "STAFF_ASSIGNED_TO_PROPERTY",
    resource: "PropertyAssignment",
    resourceId: String(assignment._id),
    metadata: { propertyId: String(property._id), staffEmail: user.email, role: parsed.data.role },
  });

  return NextResponse.json({ assignment }, { status: 201 });
}
