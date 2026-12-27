import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Invoice } from "@/models/Invoice";
import { resolveFonepayConfigForProperty } from "@/services/paymentConfig";

export async function GET(_req: Request, context: { params: Promise<{ invoiceId: string }> }) {
  const session = await getSession();
  if (!session || !session.organizationId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { invoiceId } = await context.params;
  await connectDB();

  const invoice = await Invoice.findOne({
    _id: invoiceId,
    organizationId: session.organizationId,
  })
    .populate("tenantId", "fullName unitNumber")
    .populate("propertyId", "name address")
    .lean();

  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  const fonepay = await resolveFonepayConfigForProperty(
    session.organizationId,
    String((invoice.propertyId as unknown as { _id: string })._id ?? invoice.propertyId),
    false
  );

  const outstandingAmount = Number(Math.max(0, invoice.totalAmount - invoice.paidAmount).toFixed(2));

  return NextResponse.json(
    {
      invoice: {
        _id: invoice._id,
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
