import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Property } from "@/models/Property";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });

  await connectDB();
  const items = await Property.find({})
    .populate("organizationId", "name slug subscriptionStatus")
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  return NextResponse.json({ items }, { headers: { "Cache-Control": "no-store" } });
}
