import mongoose from "mongoose";
import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { FonepayTransaction } from "@/models/FonepayTransaction";
import { PaymentGatewayConfig } from "@/models/PaymentGatewayConfig";
import { Invoice } from "@/models/Invoice";
import { Payment } from "@/models/Payment";
import { verifyFonepayTransaction } from "@/lib/fonepay";
import { extractDecryptedFonepayCredentials } from "@/services/paymentConfig";
import { recordPaymentJournal } from "@/services/accounting";

const bodySchema = z.object({
  prn: z.string().min(1),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid PRN" }, { status: 400 });
  }

  await connectDB();
  const tx = await FonepayTransaction.findOne({
    prn: parsed.data.prn,
    organizationId: session.organizationId,
  });

  if (!tx) {
    return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
  }

  if (tx.status === "VERIFIED") {
    return NextResponse.json({ verified: true, alreadyVerified: true, paymentId: tx.paymentId });
  }

  try {
    let credentials;
    if (tx.gatewayConfigId) {
      const cfg = await PaymentGatewayConfig.findOne({
        _id: tx.gatewayConfigId,
        organizationId: session.organizationId,
      }).select("+encryptedCredentials");
      if (cfg && cfg.encryptedCredentials) {
        credentials = extractDecryptedFonepayCredentials(cfg);
      }
    }

    const check = await verifyFonepayTransaction(tx.prn, credentials);
    tx.providerStatus = check.paymentStatus;

    if (!check.verified) {
      await tx.save();
      return NextResponse.json({ verified: false, paymentStatus: check.paymentStatus });
    }

    const dbSession = await mongoose.startSession();
    try {
      await dbSession.withTransaction(async () => {
        const freshTx = await FonepayTransaction.findById(tx._id).session(dbSession);
        if (!freshTx || freshTx.status === "VERIFIED") return;

        const invoice = await Invoice.findById(freshTx.invoiceId).session(dbSession);
        if (!invoice) throw new Error("Linked invoice not found");

        const receiptNumber = `RCP-FP-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
        const [payment] = await Payment.create(
          [
            {
              organizationId: freshTx.organizationId,
              invoiceId: invoice._id,
              tenantId: invoice.tenantId,
              receiptNumber,
              amount: freshTx.amount,
              method: "FONEPAY",
              reference: freshTx.prn,
              notes: "Confirmed via Fonepay thirdPartyDynamicQrGetStatus",
              recordedBy: session.userId,
            },
          ],
          { session: dbSession }
        );

        invoice.paidAmount = Number((invoice.paidAmount + freshTx.amount).toFixed(2));
        invoice.status = invoice.paidAmount >= invoice.totalAmount ? "PAID" : "PARTIAL";
        await invoice.save({ session: dbSession });

        await recordPaymentJournal({
          organizationId: String(freshTx.organizationId),
          paymentId: String(payment._id),
          receiptNumber,
          amount: freshTx.amount,
          method: "FONEPAY",
          session: dbSession,
        });

        freshTx.status = "VERIFIED";
        freshTx.paymentId = payment._id as mongoose.Types.ObjectId;
        freshTx.providerStatus = check.paymentStatus;
        freshTx.verifiedAt = new Date();
        await freshTx.save({ session: dbSession });
      });
    } finally {
      await dbSession.endSession();
    }

    const updated = await FonepayTransaction.findById(tx._id).lean();
    return NextResponse.json({
      verified: true,
      paymentStatus: check.paymentStatus,
      paymentId: updated?.paymentId,
    });
  } catch (err) {
    console.error("[Fonepay verify]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Verification failed" },
      { status: 500 }
    );
  }
}
