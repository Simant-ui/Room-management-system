import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { MarketplaceListing } from "@/models/MarketplaceListing";
import { ListingInquiry } from "@/models/ListingInquiry";
import { ListingVisitRequest } from "@/models/ListingVisitRequest";
import { RentalApplication } from "@/models/RentalApplication";
import { ListingReport } from "@/models/ListingReport";
import { getMarketplaceSettings } from "@/models/MarketplaceSettings";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const interactionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("INQUIRY"),
    listingId: z.string().min(1),
    name: z.string().min(2).max(120),
    email: z.string().email(),
    phone: z.string().min(7).max(25),
    moveInDate: z.string().max(30).optional(),
    message: z.string().min(5).max(1500),
  }),
  z.object({
    type: z.literal("VISIT"),
    listingId: z.string().min(1),
    name: z.string().min(2).max(120),
    email: z.string().email(),
    phone: z.string().min(7).max(25),
    preferredDate: z.string().min(4).max(30),
    preferredTime: z.string().min(2).max(30),
    notes: z.string().max(1000).optional(),
  }),
  z.object({
    type: z.literal("APPLICATION"),
    listingId: z.string().min(1),
    name: z.string().min(2).max(120),
    email: z.string().email(),
    phone: z.string().min(7).max(25),
    moveInDate: z.string().min(4).max(30),
    rentalMonths: z.coerce.number().int().min(1).max(120).default(6),
    occupants: z.coerce.number().int().min(1).max(50).default(1),
    notes: z.string().max(1500).optional(),
  }),
  z.object({
    type: z.literal("REPORT"),
    listingId: z.string().min(1),
    name: z.string().min(2).max(120),
    email: z.string().email().optional().or(z.literal("")),
    reason: z.string().min(3).max(120),
    details: z.string().max(1000).optional(),
  }),
]);

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = await checkRateLimit(`mkt-interact:${ip}`, 15, 300);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests. Please wait a few minutes." }, { status: 429 });
  }

  const parsed = interactionSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Please fill in all required fields correctly." }, { status: 400 });
  }

  await connectDB();
  const settings = await getMarketplaceSettings();
  const data = parsed.data;

  const listing = await MarketplaceListing.findOne({
    _id: data.listingId,
    listingStatus: "PUBLISHED",
  }).lean();
  if (!listing) {
    return NextResponse.json({ error: "This listing is no longer available." }, { status: 404 });
  }

  if (data.type === "INQUIRY") {
    if (!settings.allowInquiries) {
      return NextResponse.json({ error: "Inquiries are temporarily disabled." }, { status: 403 });
    }
    await ListingInquiry.create({
      organizationId: listing.organizationId,
      propertyId: listing.propertyId,
      listingId: listing._id,
      name: data.name,
      email: data.email,
      phone: data.phone,
      moveInDate: data.moveInDate,
      inquiryType: "INQUIRY",
      message: data.message,
      status: "NEW",
    });
    await MarketplaceListing.updateOne({ _id: listing._id }, { $inc: { inquiriesCount: 1 } });
    return NextResponse.json({ ok: true, message: "Your inquiry has been sent to the property owner." }, { status: 201 });
  }

  if (data.type === "VISIT") {
    if (!settings.allowVisits) {
      return NextResponse.json({ error: "Visit bookings are temporarily disabled." }, { status: 403 });
    }
    const conflict = await ListingVisitRequest.findOne({
      listingId: listing._id,
      preferredDate: data.preferredDate,
      preferredTime: data.preferredTime,
      status: "APPROVED",
    }).lean();
    if (conflict) {
      return NextResponse.json(
        { error: "That time slot is already booked. Please choose another date or time." },
        { status: 409 }
      );
    }
    await ListingVisitRequest.create({
      organizationId: listing.organizationId,
      listingId: listing._id,
      propertyId: listing.propertyId,
      unitId: listing.unitId,
      visitorName: data.name,
      email: data.email,
      phone: data.phone,
      preferredDate: data.preferredDate,
      preferredTime: data.preferredTime,
      notes: data.notes || "",
      status: "PENDING",
    });
    await MarketplaceListing.updateOne({ _id: listing._id }, { $inc: { visitsCount: 1 } });
    return NextResponse.json({ ok: true, message: "Your visit request has been submitted for confirmation." }, { status: 201 });
  }

  if (data.type === "APPLICATION") {
    if (!settings.allowApplications) {
      return NextResponse.json({ error: "Rental applications are temporarily disabled." }, { status: 403 });
    }
    await RentalApplication.create({
      organizationId: listing.organizationId,
      listingId: listing._id,
      propertyId: listing.propertyId,
      unitId: listing.unitId,
      fullName: data.name,
      email: data.email,
      phone: data.phone,
      moveInDate: data.moveInDate,
      rentalMonths: data.rentalMonths,
      occupants: data.occupants,
      notes: data.notes || "",
      status: "SUBMITTED",
    });
    await MarketplaceListing.updateOne({ _id: listing._id }, { $inc: { applicationsCount: 1 } });
    return NextResponse.json(
      { ok: true, message: "Your rental application has been sent to the property owner." },
      { status: 201 }
    );
  }

  await ListingReport.create({
    listingId: listing._id,
    organizationId: listing.organizationId,
    reporterName: data.name,
    reporterEmail: data.email || undefined,
    reason: data.reason,
    details: data.details || "",
    status: "OPEN",
  });
  return NextResponse.json({ ok: true, message: "Thank you. Our team will review this listing." }, { status: 201 });
}
