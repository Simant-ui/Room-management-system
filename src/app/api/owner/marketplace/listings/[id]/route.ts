import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { MarketplaceListing } from "@/models/MarketplaceListing";
import { getMarketplaceSettings } from "@/models/MarketplaceSettings";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || !session.organizationId || !["OWNER", "MANAGER"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { id } = await context.params;
  await connectDB();
  const listing = await MarketplaceListing.findOne({
    _id: id,
    organizationId: session.organizationId,
  })
    .populate("propertyId", "name city")
    .populate("unitId", "unitNumber floorNumber occupancyStatus")
    .lean();

  if (!listing) return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  return NextResponse.json({ listing });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || !session.organizationId || !["OWNER", "MANAGER"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { id } = await context.params;
  const body = await req.json();

  await connectDB();
  const settings = await getMarketplaceSettings();
  const listing = await MarketplaceListing.findOne({
    _id: id,
    organizationId: session.organizationId,
  });
  if (!listing) return NextResponse.json({ error: "Listing not found" }, { status: 404 });

  const action = String(body.action || "").toUpperCase();
  const now = new Date();

  if (action === "SUBMIT") {
    const nextStatus = settings.requireApproval ? "PENDING_APPROVAL" : "PUBLISHED";
    listing.listingStatus = nextStatus;
    if (nextStatus === "PUBLISHED") {
      listing.publishedAt = now;
      listing.expiresAt = new Date(now.getTime() + settings.listingValidityDays * 86400_000);
    }
    listing.statusHistory.push({ status: nextStatus, note: "Submitted for approval", changedAt: now });
  } else if (action === "UNPUBLISH") {
    listing.listingStatus = "UNPUBLISHED";
    listing.statusHistory.push({ status: "UNPUBLISHED", note: "Unpublished by owner", changedAt: now });
  } else if (action === "PUBLISH" && ["APPROVED", "UNPUBLISHED"].includes(listing.listingStatus)) {
    listing.listingStatus = "PUBLISHED";
    listing.publishedAt = listing.publishedAt || now;
    listing.statusHistory.push({ status: "PUBLISHED", note: "Published by owner", changedAt: now });
  } else if (action === "ARCHIVE") {
    listing.listingStatus = "ARCHIVED";
    listing.statusHistory.push({ status: "ARCHIVED", note: "Archived by owner", changedAt: now });
  } else {
    const editableFields = [
      "title",
      "description",
      "monthlyRent",
      "securityDeposit",
      "negotiable",
      "district",
      "municipality",
      "localArea",
      "publicAddress",
      "bedrooms",
      "bathrooms",
      "furnishing",
      "parkingAvailable",
      "facilities",
      "houseRules",
      "contactName",
      "contactPhone",
      "contactEmail",
      "imageKeys",
      "coverImageKey",
    ] as const;
    for (const f of editableFields) {
      if (body[f] !== undefined) {
        (listing as unknown as Record<string, unknown>)[f] = body[f];
      }
    }
    if (body.featuredRequested !== undefined) {
      listing.featuredRequested = Boolean(body.featuredRequested);
    }
  }

  await listing.save();
  return NextResponse.json({ listing });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || !session.organizationId || !["OWNER", "MANAGER"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { id } = await context.params;
  await connectDB();
  const listing = await MarketplaceListing.findOneAndUpdate(
    { _id: id, organizationId: session.organizationId },
    {
      $set: { listingStatus: "ARCHIVED" },
      $push: { statusHistory: { status: "ARCHIVED", note: "Archived by owner", changedAt: new Date() } },
    },
    { new: true }
  );
  if (!listing) return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  return NextResponse.json({ ok: true, listing });
}
