import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { MarketplaceListing } from "@/models/MarketplaceListing";
import { getMarketplaceSettings } from "@/models/MarketplaceSettings";
import { AuditLog } from "@/models/AuditLog";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const action = String(body.action || "").toUpperCase();
  const note = String(body.note || "").trim().slice(0, 600);

  await connectDB();
  const settings = await getMarketplaceSettings();
  const listing = await MarketplaceListing.findById(id);
  if (!listing) return NextResponse.json({ error: "Listing not found" }, { status: 404 });

  const now = new Date();
  if (action === "APPROVE_AND_PUBLISH") {
    listing.listingStatus = "PUBLISHED";
    listing.approvedAt = now;
    listing.publishedAt = now;
    listing.expiresAt = new Date(now.getTime() + settings.listingValidityDays * 86400_000);
    listing.rejectionReason = undefined;
  } else if (action === "APPROVE") {
    listing.listingStatus = "APPROVED";
    listing.approvedAt = now;
    listing.rejectionReason = undefined;
  } else if (action === "REJECT") {
    if (!note) return NextResponse.json({ error: "Rejection reason is required." }, { status: 400 });
    listing.listingStatus = "REJECTED";
    listing.rejectionReason = note;
  } else if (action === "REQUEST_CORRECTION") {
    if (!note) return NextResponse.json({ error: "Please specify what needs correction." }, { status: 400 });
    listing.listingStatus = "CORRECTION_REQUIRED";
    listing.rejectionReason = note;
  } else if (action === "SUSPEND") {
    if (!note) return NextResponse.json({ error: "Suspension reason is required." }, { status: 400 });
    listing.listingStatus = "SUSPENDED";
    listing.adminNotes = note;
  } else if (action === "RESTORE") {
    listing.listingStatus = "PUBLISHED";
    listing.publishedAt = listing.publishedAt || now;
  } else if (action === "UNPUBLISH") {
    listing.listingStatus = "UNPUBLISHED";
  } else if (action === "VERIFY") {
    listing.verificationStatus = listing.verificationStatus === "VERIFIED" ? "UNVERIFIED" : "VERIFIED";
  } else if (action === "FEATURE") {
    listing.isFeatured = !listing.isFeatured;
    listing.featuredUntil = listing.isFeatured
      ? new Date(now.getTime() + 14 * 86400_000)
      : undefined;
  } else if (action === "ARCHIVE") {
    listing.listingStatus = "ARCHIVED";
  } else {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  listing.statusHistory.push({
    status: action,
    note: note || `Updated by Super Admin`,
    changedAt: now,
  });
  await listing.save();

  await AuditLog.create({
    organizationId: listing.organizationId,
    actorId: session.userId,
    actorEmail: session.email,
    action: `MARKETPLACE_${action}`,
    resource: "MarketplaceListing",
    resourceId: String(listing._id),
    metadata: { note, listingStatus: listing.listingStatus },
  });

  return NextResponse.json({ listing });
}
