import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { getMarketplaceSettings, MarketplaceSettings } from "@/models/MarketplaceSettings";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  await connectDB();
  const settings = await getMarketplaceSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(req: Request) {
  const session = await getAdminSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();
  await connectDB();
  const allowed = [
    "marketplaceEnabled",
    "newListingsEnabled",
    "requireApproval",
    "autoApproveVerifiedOwners",
    "maxListingsPerOwner",
    "maxImagesPerListing",
    "listingValidityDays",
    "allowInquiries",
    "allowVisits",
    "allowApplications",
    "featuredEnabled",
    "featuredPricePerWeekNpr",
    "showPublicContact",
  ] as const;

  const update: Record<string, unknown> = {};
  for (const key of allowed) {
    if (body[key] !== undefined) update[key] = body[key];
  }

  const settings = await MarketplaceSettings.findOneAndUpdate(
    { key: "default" },
    { $set: update },
    { upsert: true, new: true }
  );
  return NextResponse.json({ settings });
}
