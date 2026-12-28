import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { MarketplaceListing, LISTING_CATEGORIES } from "@/models/MarketplaceListing";
import { getMarketplaceSettings } from "@/models/MarketplaceSettings";
import { Property } from "@/models/Property";
import { RentalUnit } from "@/models/RentalUnit";

export const dynamic = "force-dynamic";

const createListingSchema = z.object({
  propertyId: z.string().min(1),
  unitId: z.string().optional().or(z.literal("")),
  title: z.string().min(4).max(140),
  category: z.enum(LISTING_CATEGORIES),
  description: z.string().min(10).max(3000),
  highlights: z.array(z.string().max(80)).max(10).default([]),
  monthlyRent: z.coerce.number().min(0),
  securityDeposit: z.coerce.number().min(0).default(0),
  negotiable: z.boolean().default(false),
  minRentalMonths: z.coerce.number().int().min(1).max(120).default(1),
  includedCharges: z.string().max(400).default(""),
  additionalCharges: z.string().max(400).default(""),
  province: z.string().max(60).default("Bagmati"),
  district: z.string().min(2).max(60),
  municipality: z.string().max(80).default(""),
  wardNumber: z.string().max(15).default(""),
  localArea: z.string().max(100).default(""),
  publicAddress: z.string().min(3).max(240),
  mapUrl: z.string().max(400).optional(),
  bedrooms: z.coerce.number().int().min(0).max(50).default(1),
  bathrooms: z.coerce.number().int().min(0).max(50).default(1),
  kitchens: z.coerce.number().int().min(0).max(20).default(0),
  areaSqFt: z.coerce.number().min(0).optional(),
  floorNumber: z.coerce.number().int().min(-2).max(100).default(1),
  furnishing: z.enum(["UNFURNISHED", "SEMI_FURNISHED", "FULLY_FURNISHED"]).default("UNFURNISHED"),
  maxOccupants: z.coerce.number().int().min(1).max(100).optional(),
  parkingAvailable: z.boolean().default(false),
  facilities: z.array(z.string()).default([]),
  imageKeys: z.array(z.string()).max(20).default([]),
  coverImageKey: z.string().optional(),
  videoUrl: z.string().max(400).optional(),
  availableFrom: z.string().optional(),
  houseRules: z.string().max(1000).default(""),
  utilityNotes: z.string().max(600).default(""),
  visitSchedule: z.string().max(300).default("By appointment"),
  contactName: z.string().min(2).max(120),
  contactPhone: z.string().min(7).max(30),
  contactEmail: z.string().email().optional().or(z.literal("")),
  preferredContact: z.enum(["PHONE", "EMAIL", "WHATSAPP", "INQUIRY"]).default("PHONE"),
  action: z.enum(["DRAFT", "SUBMIT"]).default("DRAFT"),
  featuredRequested: z.boolean().default(false),
});

function makeSlug(title: string) {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);
  const rand = crypto.randomBytes(3).toString("hex");
  return `${base || "property"}-${rand}`;
}

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId || !["OWNER", "MANAGER"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const status = (searchParams.get("status") || "").trim().toUpperCase();
  const filter: Record<string, unknown> = { organizationId: session.organizationId };
  if (status && status !== "ALL") filter.listingStatus = status;

  await connectDB();
  const [items, counts] = await Promise.all([
    MarketplaceListing.find(filter)
      .populate("propertyId", "name city")
      .populate("unitId", "unitNumber floorNumber occupancyStatus")
      .sort({ createdAt: -1 })
      .lean(),
    MarketplaceListing.aggregate([
      { $match: { organizationId: (await import("mongoose")).Types.ObjectId.createFromHexString(session.organizationId) } },
      { $group: { _id: "$listingStatus", count: { $sum: 1 } } },
    ]),
  ]);

  const stats: Record<string, number> = { TOTAL: 0 };
  for (const c of counts) {
    stats[c._id] = c.count;
    stats.TOTAL += c.count;
  }

  return NextResponse.json({ items, stats }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId || !["OWNER", "MANAGER"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = createListingSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid listing details", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  await connectDB();
  const settings = await getMarketplaceSettings();
  if (!settings.newListingsEnabled) {
    return NextResponse.json({ error: "New listings are currently paused by the administrator." }, { status: 403 });
  }

  const existingCount = await MarketplaceListing.countDocuments({
    organizationId: session.organizationId,
    listingStatus: { $ne: "ARCHIVED" },
  });
  if (existingCount >= settings.maxListingsPerOwner) {
    return NextResponse.json(
      { error: `Maximum active listing limit (${settings.maxListingsPerOwner}) reached.` },
      { status: 403 }
    );
  }

  const data = parsed.data;
  const property = await Property.findOne({
    _id: data.propertyId,
    organizationId: session.organizationId,
  }).lean();
  if (!property) {
    return NextResponse.json({ error: "Selected property not found in your organization." }, { status: 404 });
  }

  let unitId: string | undefined;
  if (data.unitId) {
    const unit = await RentalUnit.findOne({
      _id: data.unitId,
      propertyId: property._id,
      organizationId: session.organizationId,
    }).lean();
    if (!unit) {
      return NextResponse.json({ error: "Selected rental unit not found." }, { status: 404 });
    }
    if (unit.occupancyStatus === "OCCUPIED") {
      return NextResponse.json({ error: "An occupied rental unit cannot be listed as available." }, { status: 409 });
    }
    const dup = await MarketplaceListing.findOne({
      unitId: unit._id,
      listingStatus: { $in: ["DRAFT", "PENDING_APPROVAL", "CORRECTION_REQUIRED", "APPROVED", "PUBLISHED"] },
    }).lean();
    if (dup) {
      return NextResponse.json({ error: "An active listing already exists for this rental unit." }, { status: 409 });
    }
    unitId = String(unit._id);
  }

  const isSubmit = data.action === "SUBMIT";
  const initialStatus = isSubmit
    ? settings.requireApproval
      ? "PENDING_APPROVAL"
      : "PUBLISHED"
    : "DRAFT";

  const now = new Date();
  const expiresAt = new Date(now.getTime() + settings.listingValidityDays * 86400_000);

  const listing = await MarketplaceListing.create({
    organizationId: session.organizationId,
    ownerId: session.userId,
    propertyId: property._id,
    unitId,
    slug: makeSlug(data.title),
    title: data.title,
    category: data.category,
    description: data.description,
    highlights: data.highlights,
    monthlyRent: data.monthlyRent,
    securityDeposit: data.securityDeposit,
    negotiable: data.negotiable,
    minRentalMonths: data.minRentalMonths,
    includedCharges: data.includedCharges,
    additionalCharges: data.additionalCharges,
    province: data.province,
    district: data.district,
    municipality: data.municipality,
    wardNumber: data.wardNumber,
    localArea: data.localArea,
    publicAddress: data.publicAddress,
    mapUrl: data.mapUrl || undefined,
    bedrooms: data.bedrooms,
    bathrooms: data.bathrooms,
    kitchens: data.kitchens,
    areaSqFt: data.areaSqFt,
    floorNumber: data.floorNumber,
    furnishing: data.furnishing,
    maxOccupants: data.maxOccupants,
    parkingAvailable: data.parkingAvailable,
    facilities: data.facilities,
    imageKeys: data.imageKeys.slice(0, settings.maxImagesPerListing),
    coverImageKey: data.coverImageKey || data.imageKeys[0],
    videoUrl: data.videoUrl || undefined,
    availableFrom: data.availableFrom ? new Date(data.availableFrom) : now,
    houseRules: data.houseRules,
    utilityNotes: data.utilityNotes,
    visitSchedule: data.visitSchedule,
    contactName: data.contactName,
    contactPhone: data.contactPhone,
    contactEmail: data.contactEmail || undefined,
    preferredContact: data.preferredContact,
    featuredRequested: data.featuredRequested,
    listingStatus: initialStatus,
    publishedAt: initialStatus === "PUBLISHED" ? now : undefined,
    expiresAt: initialStatus === "PUBLISHED" ? expiresAt : undefined,
    statusHistory: [
      {
        status: initialStatus,
        note: isSubmit ? "Submitted by owner" : "Saved as draft",
        changedAt: now,
      },
    ],
  });

  return NextResponse.json({ listing }, { status: 201 });
}
