import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { MarketplaceListing } from "@/models/MarketplaceListing";
import { getMarketplaceSettings } from "@/models/MarketplaceSettings";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    await connectDB();
    const settings = await getMarketplaceSettings();

    const query: Record<string, unknown> = { listingStatus: "PUBLISHED" };
    if (Types.ObjectId.isValid(slug) && slug.length === 24) {
      query.$or = [{ slug: slug.toLowerCase() }, { _id: slug }];
    } else {
      query.slug = slug.toLowerCase();
    }

    const listing = await MarketplaceListing.findOneAndUpdate(
      query,
      { $inc: { viewsCount: 1 } },
      { new: true }
    ).lean();

    if (!listing) {
      return NextResponse.json({ error: "Listing not found or unavailable." }, { status: 404 });
    }

    const similar = await MarketplaceListing.find({
      _id: { $ne: listing._id },
      listingStatus: "PUBLISHED",
      $or: [{ district: listing.district }, { category: listing.category }],
    })
      .select("slug title category monthlyRent district localArea bedrooms bathrooms coverImageKey imageKeys verificationStatus isFeatured")
      .sort({ isFeatured: -1, publishedAt: -1 })
      .limit(3)
      .lean();

    return NextResponse.json({
      listing: {
        _id: String(listing._id),
        slug: listing.slug,
        title: listing.title,
        category: listing.category,
        description: listing.description,
        highlights: listing.highlights || [],
        monthlyRent: listing.monthlyRent,
        securityDeposit: listing.securityDeposit,
        negotiable: listing.negotiable,
        minRentalMonths: listing.minRentalMonths,
        includedCharges: listing.includedCharges,
        additionalCharges: listing.additionalCharges,
        province: listing.province,
        district: listing.district,
        municipality: listing.municipality,
        wardNumber: listing.wardNumber,
        localArea: listing.localArea,
        publicAddress: listing.publicAddress,
        mapUrl: listing.mapUrl || null,
        bedrooms: listing.bedrooms,
        bathrooms: listing.bathrooms,
        kitchens: listing.kitchens,
        areaSqFt: listing.areaSqFt ?? null,
        floorNumber: listing.floorNumber,
        furnishing: listing.furnishing,
        maxOccupants: listing.maxOccupants ?? null,
        parkingAvailable: listing.parkingAvailable,
        facilities: listing.facilities || [],
        images: (listing.imageKeys || []).map((k) => `/api/files/public/${k.replace(/^public\//, "")}`),
        videoUrl: listing.videoUrl || null,
        availableFrom: listing.availableFrom,
        houseRules: listing.houseRules,
        utilityNotes: listing.utilityNotes,
        visitSchedule: listing.visitSchedule,
        contact: settings.showPublicContact
          ? {
              name: listing.contactName,
              phone: listing.contactPhone,
              email: listing.contactEmail || null,
              preferredContact: listing.preferredContact,
            }
          : {
              name: listing.contactName,
              phone: null,
              email: null,
              preferredContact: "INQUIRY",
            },
        isVerified: listing.verificationStatus === "VERIFIED",
        isFeatured: Boolean(listing.isFeatured),
        viewsCount: listing.viewsCount,
        publishedAt: listing.publishedAt,
      },
      features: {
        allowInquiries: settings.allowInquiries,
        allowVisits: settings.allowVisits,
        allowApplications: settings.allowApplications,
      },
      similar: similar.map((s) => {
        const cover = s.coverImageKey || s.imageKeys?.[0];
        return {
          _id: String(s._id),
          slug: s.slug,
          title: s.title,
          category: s.category,
          monthlyRent: s.monthlyRent,
          district: s.district,
          localArea: s.localArea,
          bedrooms: s.bedrooms,
          bathrooms: s.bathrooms,
          coverImage: cover ? `/api/files/public/${cover.replace(/^public\//, "")}` : null,
          isVerified: s.verificationStatus === "VERIFIED",
          isFeatured: Boolean(s.isFeatured),
        };
      }),
    });
  } catch (err) {
    console.error("[Marketplace Detail GET]", err);
    return NextResponse.json({ error: "Could not load listing details." }, { status: 500 });
  }
}
