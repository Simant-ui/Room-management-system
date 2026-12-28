import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { Property } from "@/models/Property";
import { ListingInquiry } from "@/models/ListingInquiry";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const inquirySchema = z.object({
  propertyId: z.string().min(1),
  name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().min(7).max(25),
  moveInDate: z.string().max(30).optional(),
  inquiryType: z.enum(["INQUIRY", "VISIT_REQUEST"]).default("INQUIRY"),
  message: z.string().min(5).max(1500),
});

export async function GET() {
  const session = await getSession();
  if (!session || !session.organizationId || session.role === "TENANT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await connectDB();
  const items = await ListingInquiry.find({ organizationId: session.organizationId })
    .populate("propertyId", "name city")
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return NextResponse.json({ items }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = await checkRateLimit(`inquiry:${ip}`, 10, 300);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests. Please wait a few minutes." }, { status: 429 });
  }

  const parsed = inquirySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Please complete all required inquiry fields." }, { status: 400 });
  }

  await connectDB();
  const property = await Property.findOne({
    _id: parsed.data.propertyId,
    isListedOnMarketplace: true,
  })
    .select("_id organizationId name")
    .lean();

  if (!property) {
    return NextResponse.json({ error: "This listing is no longer available." }, { status: 404 });
  }

  const inquiry = await ListingInquiry.create({
    organizationId: property.organizationId,
    propertyId: property._id,
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone,
    moveInDate: parsed.data.moveInDate,
    inquiryType: parsed.data.inquiryType,
    message: parsed.data.message,
    status: "NEW",
  });

  return NextResponse.json(
    {
      ok: true,
      id: String(inquiry._id),
      message: "Your request has been sent to the property owner.",
    },
    { status: 201 }
  );
}
