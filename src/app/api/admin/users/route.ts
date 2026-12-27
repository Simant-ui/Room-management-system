import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { AuditLog } from "@/models/AuditLog";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });

  await connectDB();
  const users = await User.find({})
    .populate("organizationId", "name slug plan subscriptionStatus")
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  return NextResponse.json({ items: users }, { headers: { "Cache-Control": "no-store" } });
}

const toggleSchema = z.object({
  userId: z.string().min(1),
  isActive: z.boolean(),
});

export async function PATCH(req: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });

  const parsed = toggleSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  await connectDB();
  const target = await User.findById(parsed.data.userId);
  if (!target) return NextResponse.json({ error: "User not found" }, { status: 404 });

  // Protect the final active Super Admin account from accidental lockout
  if (target.role === "SUPER_ADMIN" && !parsed.data.isActive) {
    const activeAdmins = await User.countDocuments({ role: "SUPER_ADMIN", isActive: true });
    if (activeAdmins <= 1) {
      return NextResponse.json(
        { error: "Cannot suspend the last active Super Admin account." },
        { status: 400 }
      );
    }
  }

  target.isActive = parsed.data.isActive;
  await target.save();

  await AuditLog.create({
    actorId: admin.userId,
    actorEmail: admin.email,
    action: parsed.data.isActive ? "ADMIN_USER_ACTIVATED" : "ADMIN_USER_SUSPENDED",
    resource: "User",
    resourceId: String(target._id),
    metadata: { targetEmail: target.email },
  });

  return NextResponse.json({ ok: true, isActive: target.isActive });
}
