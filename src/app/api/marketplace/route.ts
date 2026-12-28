import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { MarketplaceListing, LISTING_CATEGORIES } from "@/models/MarketplaceListing";
import { getMarketplaceSettings } from "@/models/MarketplaceSettings";

export const dynamic = "force-dynamic";

function escRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(req: Request) {
  try {
    await connectDB();
    const settings = await getMarketplaceSettings();
    if (!settings.marketplaceEnabled) {
      return NextResponse.json({
        items: [],
        total: 0,
        page: 1,
        limit: 12,
        districts: [],
        categories: [...LISTING_CATEGORIES],
        marketplaceDisabled: true,
      });
    }

    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").trim();
    const district = (searchParams.get("district") || searchParams.get("city") || "").trim();
    const category = (searchParams.get("category") || searchParams.get("type") || "").trim().toUpperCase();
    const furnishing = (searchParams.get("furnishing") || "").trim().toUpperCase();
    const facility = (searchParams.get("facility") || "").trim().toUpperCase();
    const bedrooms = Number(searchParams.get("bedrooms") || 0);
    const minRent = Number(searchParams.get("minRent") || 0);
    const maxRent = Number(searchParams.get("maxRent") || 0);
    const featuredOnly = searchParams.get("featured") === "true";
    const verifiedOnly = searchParams.get("verified") === "true";
    const sortKey = searchParams.get("sort") || "newest";
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(48, Math.max(1, Number(searchParams.get("limit") || 12)));
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = {
      listingStatus: "PUBLISHED",
    };

    if (district) {
      const rx = { $regex: escRegex(district), $options: "i" };
      filter.$and = [
        { $or: [{ district: rx }, { municipality: rx }, { localArea: rx }, { publicAddress: rx }] },
      ];
    }
    if (category && (LISTING_CATEGORIES as readonly string[]).includes(category)) {
      filter.category = category;
    }
    if (furnishing && ["UNFURNISHED", "SEMI_FURNISHED", "FULLY_FURNISHED"].includes(furnishing)) {
      filter.furnishing = furnishing;
    }
    if (facility) {
      filter.facilities = facility;
    }
    if (bedrooms > 0) {
      filter.bedrooms = { $gte: bedrooms };
    }
    if (featuredOnly) {
      filter.isFeatured = true;
    }
    if (verifiedOnly) {
      filter.verificationStatus = "VERIFIED";
    }
    if (minRent > 0 || maxRent > 0) {
      const cond: Record<string, number> = {};
      if (minRent > 0) cond.$gte = minRent;
      if (maxRent > 0) cond.$lte = maxRent;
      filter.monthlyRent = cond;
    }
    if (q) {
      const rx = { $regex: escRegex(q), $options: "i" };
      filter.$or = [
        { title: rx },
        { description: rx },
        { district: rx },
        { municipality: rx },
        { localArea: rx },
        { publicAddress: rx },
      ];
    }

    const sortObj: Record<string, 1 | -1> =
      sortKey === "price_asc"
        ? { monthlyRent: 1 }
        : sortKey === "price_desc"
          ? { monthlyRent: -1 }
          : sortKey === "views"
            ? { viewsCount: -1 }
            : { isFeatured: -1, publishedAt: -1, createdAt: -1 };

    const [items, total, districts] = await Promise.all([
      MarketplaceListing.find(filter)
        .select(
          "slug title category monthlyRent securityDeposit negotiable province district municipality localArea publicAddress bedrooms bathrooms furnishing parkingAvailable facilities imageKeys coverImageKey availableFrom verificationStatus isFeatured viewsCount publishedAt"
        )
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      MarketplaceListing.countDocuments(filter),
      MarketplaceListing.distinct("district", { listingStatus: "PUBLISHED" }),
    ]);

    return NextResponse.json({
      items: items.map((l) => {
        const cover = l.coverImageKey || l.imageKeys?.[0];
        return {
          _id: String(l._id),
          slug: l.slug,
          title: l.title,
          category: l.category,
          monthlyRent: l.monthlyRent,
          securityDeposit: l.securityDeposit,
          negotiable: l.negotiable,
          province: l.province,
          district: l.district,
          municipality: l.municipality,
          localArea: l.localArea,
          publicAddress: l.publicAddress,
          bedrooms: l.bedrooms,
          bathrooms: l.bathrooms,
          furnishing: l.furnishing,
          parkingAvailable: l.parkingAvailable,
          facilities: l.facilities?.slice(0, 6) || [],
          coverImage: cover ? `/api/files/public/${cover.replace(/^public\//, "")}` : null,
          availableFrom: l.availableFrom,
          isVerified: l.verificationStatus === "VERIFIED",
          isFeatured: Boolean(l.isFeatured),
          viewsCount: l.viewsCount || 0,
          publishedAt: l.publishedAt,
        };
      }),
      total,
      page,
      limit,
      districts: districts.filter(Boolean).sort(),
      categories: [...LISTING_CATEGORIES],
    });
  } catch (err) {
    console.error("[Marketplace Public GET]", err);
    return NextResponse.json(
      { error: "We couldn't load the properties right now. Please try again." },
      { status: 500 }
    );
  }
}
