import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Invoice } from "@/models/Invoice";
import { FonepayTransaction } from "@/models/FonepayTransaction";
import { generateDynamicQr } from "@/lib/fonepay";
import {
  resolveFonepayConfigForProperty,
  extractDecryptedFonepayCredentials,
} from "@/services/paymentConfig";

const bodySchema = z.object({
  invoiceId: z.string().min(1),
  amount: z.coerce.number().positive(),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const parsed = bodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 });
    }

    await connectDB();
    const invoice = await Invoice.findOne({
      _id: parsed.data.invoiceId,
      organizationId: session.organizationId,
    }).lean();

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const ownerConfig = await resolveFonepayConfigForProperty(
      session.organizationId,
      String(invoice.propertyId),
      true
    );

    if (!ownerConfig || !ownerConfig.enabled) {
      return NextResponse.json(
        { error: "Fonepay is not enabled for this property." },
        { status: 400 }
      );
    }

    if (ownerConfig.mode !== "DYNAMIC_QR" || !ownerConfig.hasDynamicCredentials) {
      return NextResponse.json(
        { error: "Dynamic QR API mode is not configured for this property owner. Use Static QR instead." },
        { status: 400 }
      );
    }

    const credentials = extractDecryptedFonepayCredentials(ownerConfig);
    const qr = await generateDynamicQr({
      amount: parsed.data.amount,
      remarks1: `INV ${invoice.invoiceNumber}`,
      remarks2: ownerConfig.merchantName.slice(0, 30),
      credentials,
    });

    await FonepayTransaction.create({
      organizationId: session.organizationId,
      invoiceId: invoice._id,
      gatewayConfigId: ownerConfig._id,
      initiatedBy: session.userId,
      prn: qr.prn,
      amount: qr.amount,
      status: "PENDING",
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    return NextResponse.json(qr, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[Fonepay generate-qr]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate Fonepay QR" },
      { status: 500 }
    );
  }
}
