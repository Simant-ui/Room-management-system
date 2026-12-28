import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { ListingInquiry } from "@/models/ListingInquiry";
import { ListingVisitRequest } from "@/models/ListingVisitRequest";
import { RentalApplication } from "@/models/RentalApplication";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || !session.organizationId || !["OWNER", "MANAGER"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await connectDB();
  const [inquiries, visits, applications] = await Promise.all([
    ListingInquiry.find({ organizationId: session.organizationId })
      .populate("propertyId", "name city")
      .populate("listingId", "title slug")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
    ListingVisitRequest.find({ organizationId: session.organizationId })
      .populate("listingId", "title slug")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
    RentalApplication.find({ organizationId: session.organizationId })
      .populate("listingId", "title slug monthlyRent securityDeposit unitId")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
  ]);

  return NextResponse.json({ inquiries, visits, applications }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId || !["OWNER", "MANAGER"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { kind, id, status, note } = body;
  if (!kind || !id || !status) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  await connectDB();
  if (kind === "INQUIRY") {
    const doc = await ListingInquiry.findOneAndUpdate(
      { _id: id, organizationId: session.organizationId },
      { $set: { status, ...(note ? { ownerReply: String(note).slice(0, 1000) } : {}) } },
      { new: true }
    );
    if (!doc) return NextResponse.json({ error: "Inquiry not found" }, { status: 404 });
    return NextResponse.json({ item: doc });
  }
  if (kind === "VISIT") {
    const doc = await ListingVisitRequest.findOneAndUpdate(
      { _id: id, organizationId: session.organizationId },
      { $set: { status, ...(note ? { ownerNotes: String(note).slice(0, 600) } : {}) } },
      { new: true }
    );
    if (!doc) return NextResponse.json({ error: "Visit request not found" }, { status: 404 });
    return NextResponse.json({ item: doc });
  }
  if (kind === "APPLICATION") {
    const doc = await RentalApplication.findOneAndUpdate(
      { _id: id, organizationId: session.organizationId },
      { $set: { status, ...(note ? { ownerNotes: String(note).slice(0, 600) } : {}) } },
      { new: true }
    );
    if (!doc) return NextResponse.json({ error: "Application not found" }, { status: 404 });
    return NextResponse.json({ item: doc });
  }

  return NextResponse.json({ error: "Invalid interaction kind" }, { status: 400 });
}
