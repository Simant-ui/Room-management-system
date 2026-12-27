import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { PaymentVerification } from "@/models/PaymentVerification";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId || session.role === "TENANT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const filter: Record<string, unknown> = { organizationId: session.organizationId };
  if (status && ["PENDING_VERIFICATION", "APPROVED", "REJECTED"].includes(status)) {
    filter.status = status;
  }

  await connectDB();
  const items = await PaymentVerification.find(filter)
    .populate("tenantId", "fullName unitNumber")
    .populate("propertyId", "name")
    .populate("invoiceId", "invoiceNumber billingMonth totalAmount paidAmount")
    .populate("reviewedBy", "name email")
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return NextResponse.json({ items }, { headers: { "Cache-Control": "no-store" } });
}
