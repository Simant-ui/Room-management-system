import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Property } from "@/models/Property";
import { Tenant } from "@/models/Tenant";
import { Invoice } from "@/models/Invoice";
import { RentalUnit } from "@/models/RentalUnit";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId || session.role === "TENANT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  if (q.length < 2) {
    return NextResponse.json({ properties: [], tenants: [], invoices: [], units: [] });
  }

  const regex = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  await connectDB();

  const [properties, tenants, invoices, units] = await Promise.all([
    Property.find({
      organizationId: session.organizationId,
      $or: [{ name: regex }, { address: regex }, { city: regex }],
    })
      .select("name city type")
      .limit(5)
      .lean(),
    Tenant.find({
      organizationId: session.organizationId,
      $or: [{ fullName: regex }, { phone: regex }, { unitNumber: regex }],
    })
      .select("fullName phone unitNumber")
      .limit(5)
      .lean(),
    Invoice.find({
      organizationId: session.organizationId,
      $or: [{ invoiceNumber: regex }, { billingMonth: regex }],
    })
      .select("invoiceNumber billingMonth totalAmount status")
      .limit(5)
      .lean(),
    RentalUnit.find({
      organizationId: session.organizationId,
      $or: [{ unitNumber: regex }, { buildingName: regex }],
    })
      .select("unitNumber floorNumber occupancyStatus")
      .limit(5)
      .lean(),
  ]);

  return NextResponse.json(
    { properties, tenants, invoices, units },
    { headers: { "Cache-Control": "no-store" } }
  );
}
