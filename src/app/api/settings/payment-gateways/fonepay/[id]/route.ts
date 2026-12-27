import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { PaymentGatewayConfig } from "@/models/PaymentGatewayConfig";
import { PropertyPaymentConfig } from "@/models/PropertyPaymentConfig";

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || !session.organizationId || !["OWNER", "MANAGER"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  await connectDB();

  const deleted = await PaymentGatewayConfig.findOneAndDelete({
    _id: id,
    scope: "ORGANIZATION",
    organizationId: session.organizationId,
  });

  if (!deleted) {
    return NextResponse.json({ error: "Configuration not found" }, { status: 404 });
  }

  await PropertyPaymentConfig.deleteMany({
    organizationId: session.organizationId,
    gatewayConfigId: id,
  });

  return NextResponse.json({ ok: true });
}
