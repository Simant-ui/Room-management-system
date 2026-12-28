import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { MarketplaceListing } from "@/models/MarketplaceListing";
import { ListingReport } from "@/models/ListingReport";
import { ListingInquiry } from "@/models/ListingInquiry";
import { ListingVisitRequest } from "@/models/ListingVisitRequest";
import { RentalApplication } from "@/models/RentalApplication";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const session = await getAdminSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const status = (searchParams.get("status") || "").trim().toUpperCase();
  const q = (searchParams.get("q") || "").trim();

  const filter: Record<string, unknown> = {};
  if (status && status !== "ALL") filter.listingStatus = status;
  if (q) {
    const rx = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    filter.$or = [{ title: rx }, { district: rx }, { localArea: rx }, { contactName: rx }];
  }

  await connectDB();
  const [items, statusAgg, inquiriesTotal, visitsTotal, applicationsTotal, openReports, reports] =
    await Promise.all([
      MarketplaceListing.find(filter)
        .populate("organizationId", "name")
        .populate("ownerId", "name email")
        .populate("propertyId", "name city")
        .sort({ createdAt: -1 })
        .limit(200)
        .lean(),
      MarketplaceListing.aggregate([
        { $group: { _id: "$listingStatus", count: { $sum: 1 } } },
      ]),
      ListingInquiry.countDocuments({}),
      ListingVisitRequest.countDocuments({}),
      RentalApplication.countDocuments({}),
      ListingReport.countDocuments({ status: "OPEN" }),
      ListingReport.find({ status: "OPEN" })
        .populate("listingId", "title slug listingStatus")
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
    ]);

  const counts: Record<string, number> = { TOTAL: 0 };
  for (const c of statusAgg) {
    counts[c._id] = c.count;
    counts.TOTAL += c.count;
  }

  return NextResponse.json(
    {
      items,
      counts,
      metrics: {
        inquiriesTotal,
        visitsTotal,
        applicationsTotal,
        openReports,
      },
      reports,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
