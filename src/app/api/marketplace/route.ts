import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Property } from "@/models/Property";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const city = searchParams.get("city");
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(40, Math.max(1, Number(searchParams.get("limit") || 12)));
  const skip = (page - 1) * limit;

  await connectDB();
  const filter: Record<string, unknown> = { isListedOnMarketplace: true };
  if (city) filter.city = { $regex: city, $options: "i" };

  const [items, total] = await Promise.all([
    Property.find(filter)
      .select("name address city type description monthlyRentFrom totalUnits occupiedUnits imageKeys")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Property.countDocuments(filter),
  ]);

  return NextResponse.json({ items, total, page, limit });
}
