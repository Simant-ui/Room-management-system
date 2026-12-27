import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { OwnerApplication } from "@/models/OwnerApplication";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const filter: Record<string, unknown> = {};
  if (status && ["PENDING_APPROVAL", "APPROVED", "REJECTED"].includes(status)) {
    filter.status = status;
  }

  await connectDB();
  const [items, countsAgg] = await Promise.all([
    OwnerApplication.find(filter).sort({ createdAt: -1 }).limit(150).lean(),
    OwnerApplication.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
  ]);

  const counts: Record<string, number> = {};
  for (const r of countsAgg) counts[r._id] = r.count;

  return NextResponse.json({ items, counts }, { headers: { "Cache-Control": "no-store" } });
}
