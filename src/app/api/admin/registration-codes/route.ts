import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { RegistrationCode } from "@/models/RegistrationCode";
import { generateRegistrationCode } from "@/lib/credentials";
import { AuditLog } from "@/models/AuditLog";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });

  await connectDB();
  const items = await RegistrationCode.find({}).sort({ createdAt: -1 }).limit(100).lean();
  return NextResponse.json({ items }, { headers: { "Cache-Control": "no-store" } });
}

const createSchema = z.object({
  maxUses: z.coerce.number().int().min(1).max(500).default(1),
  assignedPlan: z.enum(["FREE", "STARTER", "PRO", "ENTERPRISE"]).default("PRO"),
  trialDays: z.coerce.number().int().min(0).max(365).default(30),
  expiresInDays: z.coerce.number().int().min(1).max(365).optional(),
  notes: z.string().max(300).optional(),
});

export async function POST(req: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });

  const parsed = createSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid code settings" }, { status: 400 });

  await connectDB();
  const code = generateRegistrationCode();
  const expiresAt = parsed.data.expiresInDays
    ? new Date(Date.now() + parsed.data.expiresInDays * 86400000)
    : undefined;

  const doc = await RegistrationCode.create({
    code,
    maxUses: parsed.data.maxUses,
    assignedPlan: parsed.data.assignedPlan,
    trialDays: parsed.data.trialDays,
    expiresAt,
    notes: parsed.data.notes,
    isActive: true,
    createdBy: admin.userId,
  });

  await AuditLog.create({
    actorId: admin.userId,
    actorEmail: admin.email,
    action: "REGISTRATION_CODE_CREATED",
    resource: "RegistrationCode",
    resourceId: String(doc._id),
    metadata: { code, maxUses: doc.maxUses, assignedPlan: doc.assignedPlan },
  });

  return NextResponse.json({ code: doc }, { status: 201 });
}

export async function PATCH(req: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });

  const { id, isActive } = (await req.json()) as { id?: string; isActive?: boolean };
  if (!id || typeof isActive !== "boolean") return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  await connectDB();
  const doc = await RegistrationCode.findByIdAndUpdate(id, { $set: { isActive } }, { new: true });
  if (!doc) return NextResponse.json({ error: "Code not found" }, { status: 404 });

  return NextResponse.json({ code: doc });
}
