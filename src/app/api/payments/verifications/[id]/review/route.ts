import mongoose from "mongoose";
import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { PaymentVerification } from "@/models/PaymentVerification";
import { Invoice } from "@/models/Invoice";
import { Payment } from "@/models/Payment";
import { AuditLog } from "@/models/AuditLog";
import { recordPaymentJournal } from "@/services/accounting";

const reviewSchema = z.object({
  action: z.enum(["APPROVE", "REJECT"]),
  rejectionReason: z.string().max(500).optional(),
});

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || !session.organizationId || !["OWNER", "MANAGER"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = reviewSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid review action" }, { status: 400 });
  }

  const { id } = await context.params;
  await connectDB();

  if (parsed.data.action === "REJECT") {
    const updated = await PaymentVerification.findOneAndUpdate(
      { _id: id, organizationId: session.organizationId, status: "PENDING_VERIFICATION" },
      {
        $set: {
          status: "REJECTED",
          rejectionReason: parsed.data.rejectionReason || "Payment could not be verified in bank statement.",
          reviewedBy: session.userId,
          reviewedAt: new Date(),
        },
      },
      { new: true }
    );
    if (!updated) {
      return NextResponse.json({ error: "Pending verification not found" }, { status: 404 });
    }
    await AuditLog.create({
      organizationId: session.organizationId,
      actorId: session.userId,
      actorEmail: session.email,
      action: "PAYMENT_VERIFICATION_REJECTED",
      resource: "PaymentVerification",
      resourceId: String(updated._id),
      metadata: { reason: updated.rejectionReason },
    });
    return NextResponse.json({ verification: updated });
  }

  // APPROVE inside a MongoDB transaction (prevents double-allocation & keeps ledger balanced)
  const dbSession = await mongoose.startSession();
  try {
    let resultPaymentId: string | undefined;
    await dbSession.withTransaction(async () => {
      const verification = await PaymentVerification.findOne({
        _id: id,
        organizationId: session.organizationId,
        status: "PENDING_VERIFICATION",
      }).session(dbSession);

      if (!verification) {
        throw new Error("Pending verification not found or already reviewed.");
      }

      const dupApproved = await PaymentVerification.exists({
        _id: { $ne: verification._id },
        organizationId: session.organizationId,
        transactionReference: verification.transactionReference,
        status: "APPROVED",
      }).session(dbSession);

      if (dupApproved) {
        throw new Error("Duplicate transaction reference already approved.");
      }

      const invoice = await Invoice.findOne({
        _id: verification.invoiceId,
        organizationId: session.organizationId,
      }).session(dbSession);

      if (!invoice) {
        throw new Error("Invoice not found.");
      }

      const receiptNumber = `RCP-SQ-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
      const [payment] = await Payment.create(
        [
          {
            organizationId: session.organizationId,
            invoiceId: invoice._id,
            tenantId: invoice.tenantId,
            receiptNumber,
            amount: verification.amount,
            method: "FONEPAY",
            reference: verification.transactionReference,
            notes: `Static QR verified by ${session.email}`,
            recordedBy: session.userId,
          },
        ],
        { session: dbSession }
      );
      resultPaymentId = String(payment._id);

      invoice.paidAmount = Number((invoice.paidAmount + verification.amount).toFixed(2));
      invoice.status = invoice.paidAmount >= invoice.totalAmount ? "PAID" : "PARTIAL";
      await invoice.save({ session: dbSession });

      await recordPaymentJournal({
        organizationId: session.organizationId!,
        paymentId: String(payment._id),
        receiptNumber,
        amount: verification.amount,
        method: "FONEPAY",
        session: dbSession,
      });

      verification.status = "APPROVED";
      verification.reviewedBy = new mongoose.Types.ObjectId(session.userId);
      verification.reviewedAt = new Date();
      verification.paymentId = payment._id as mongoose.Types.ObjectId;
      await verification.save({ session: dbSession });

      await AuditLog.create(
        [
          {
            organizationId: session.organizationId,
            actorId: session.userId,
            actorEmail: session.email,
            action: "PAYMENT_VERIFICATION_APPROVED",
            resource: "PaymentVerification",
            resourceId: String(verification._id),
            metadata: { paymentId: resultPaymentId, amount: verification.amount },
          },
        ],
        { session: dbSession }
      );
    });

    return NextResponse.json({ ok: true, status: "APPROVED", paymentId: resultPaymentId });
  } catch (err) {
    console.error("[PaymentVerification Approve]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Approval failed" },
      { status: 409 }
    );
  } finally {
    await dbSession.endSession();
  }
}
