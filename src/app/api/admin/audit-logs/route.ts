import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { AuditLog } from "@/models/AuditLog";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const action = searchParams.get("action");
  const filter: Record<string, unknown> = {};
  if (action) filter.action = { $regex: action, $options: "i" };

  await connectDB();
  const items = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(150).lean();
  return NextResponse.json({ items }, { headers: { "Cache-Control": "no-store" } });
}
