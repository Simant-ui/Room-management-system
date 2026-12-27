import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { Property } from "@/models/Property";
import { propertySchema } from "@/lib/billing";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || 20)));
  const skip = (page - 1) * limit;

  await connectDB();
  const [items, total] = await Promise.all([
    Property.find({ organizationId: session.organizationId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Property.countDocuments({ organizationId: session.organizationId }),
  ]);

  return NextResponse.json({ items, total, page, limit });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId || session.role === "TENANT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = propertySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid property data", details: parsed.error.flatten() }, { status: 400 });
    }

    await connectDB();
    const property = await Property.create({
      ...parsed.data,
      organizationId: session.organizationId,
    });

    return NextResponse.json({ property }, { status: 201 });
  } catch (err) {
    console.error("[Properties POST]", err);
    return NextResponse.json({ error: "Failed to create property" }, { status: 500 });
  }
}
