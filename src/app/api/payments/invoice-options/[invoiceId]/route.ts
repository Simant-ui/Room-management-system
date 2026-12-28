import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Invoice } from "@/models/Invoice";
import { Tenant } from "@/models/Tenant";
import { resolveFonepayConfigForProperty } from "@/services/paymentConfig";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, context: { params: Promise<{ invoiceId: string }> }) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { invoiceId } = await context.params;
  await connectDB();

  let invoice = null;

  if (session.role === "TENANT") {
    // Multi-owner safe: resolve ALL authorized rental memberships for this tenant user
    const rentals = await Tenant.find({
      $or: [{ userId: session.userId }, { email: session.email.toLowerCase() }],
    })
      .select("_id")
      .lean();
    const tenantIds = rentals.map((r) => r._id);
    if (tenantIds.length === 0) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    invoice = await Invoice.findOne({
      _id: invoiceId,
      tenantId: { $in: tenantIds },
      status: { $nin: ["DRAFT", "VOID"] },
    })
      .populate("tenantId", "fullName unitNumber")
      .populate("propertyId", "name address")
      .populate("organizationId", "name")
      .lean();
  } else if (session.organizationId) {
    invoice = await Invoice.findOne({
      _id: invoiceId,
      organizationId: session.organizationId,
    })
      .populate("tenantId", "fullName unitNumber")
      .populate("propertyId", "name address")
      .populate("organizationId", "name")
      .lean();
  } else {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  // Always resolve the QR from the INVOICE's actual owner organization (never session.organizationId!)
  const invoiceOrgId = String(
    (invoice.organizationId as unknown as { _id?: string })?._id ?? invoice.organizationId
  );
  const propertyId = String(
    (invoice.propertyId as unknown as { _id?: string })?._id ?? invoice.propertyId
  );

  const fonepay = await resolveFonepayConfigForProperty(invoiceOrgId, propertyId, false);
  const outstandingAmount = Number(Math.max(0, invoice.totalAmount - invoice.paidAmount).toFixed(2));

  return NextResponse.json(
    {
      invoice: {
        _id: String(invoice._id),
        invoiceNumber: invoice.invoiceNumber,
        billingMonth: invoice.billingMonth,
        rentAmount: invoice.rentAmount,
        electricityAmount: invoice.electricityAmount,
        waterAmount: invoice.waterAmount,
        maintenanceAmount: invoice.maintenanceAmount,
        previousBalance: invoice.previousBalance,
        totalAmount: invoice.totalAmount,
        paidAmount: invoice.paidAmount,
        outstandingAmount,
        status: invoice.status,
        tenant: invoice.tenantId,
        property: invoice.propertyId,
        organization: invoice.organizationId,
      },
      fonepay: fonepay
        ? {
            enabled: fonepay.enabled,
            mode: fonepay.mode,
            merchantName: fonepay.merchantName,
            bankName: fonepay.bankName,
            accountHolderName: fonepay.accountHolderName,
            qrImageUrl: fonepay.qrImageUrl,
            paymentInstructions: fonepay.paymentInstructions,
            dynamicAvailable: fonepay.hasDynamicCredentials && fonepay.mode === "DYNAMIC_QR",
          }
        : null,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
