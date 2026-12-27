import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Property } from "@/models/Property";
import { PaymentGatewayConfig } from "@/models/PaymentGatewayConfig";
import { PropertyPaymentConfig } from "@/models/PropertyPaymentConfig";

const assignSchema = z.object({
  propertyId: z.string().min(1),
  gatewayConfigId: z.string().min(1),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId || !["OWNER", "MANAGER"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = assignSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid assignment" }, { status: 400 });
  }

  await connectDB();
  const [property, config] = await Promise.all([
    Property.findOne({ _id: parsed.data.propertyId, organizationId: session.organizationId }).lean(),
    PaymentGatewayConfig.findOne({
      _id: parsed.data.gatewayConfigId,
      scope: "ORGANIZATION",
      organizationId: session.organizationId,
    }).lean(),
  ]);

  if (!property || !config) {
    return NextResponse.json({ error: "Property or gateway configuration not found in organization" }, { status: 404 });
  }

  const mapping = await PropertyPaymentConfig.findOneAndUpdate(
    { organizationId: session.organizationId, propertyId: property._id },
    { $set: { gatewayConfigId: config._id } },
    { upsert: true, new: true }
  );

  return NextResponse.json({ mapping });
}
