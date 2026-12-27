import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Invoice } from "@/models/Invoice";
import { PaymentVerification } from "@/models/PaymentVerification";
import { AuditLog } from "@/models/AuditLog";
import { resolveFonepayConfigForProperty } from "@/services/paymentConfig";

const proofSchema = z.object({
  invoiceId: z.string().min(1),
  amount: z.coerce.number().positive(),
  transactionReference: z.string().min(3).max(120),
  screenshotAssetId: z.string().optional(),
  notes: z.string().max(500).optional(),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = proofSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payment proof", details: parsed.error.flatten() }, { status: 400 });
  }

  await connectDB();
  const invoice = await Invoice.findOne({
    _id: parsed.data.invoiceId,
    organizationId: session.organizationId,
  }).lean();

  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  // Prevent reusing an already-approved bank transaction reference within the org
  const alreadyApproved = await PaymentVerification.exists({
    organizationId: session.organizationId,
    transactionReference: parsed.data.transactionReference.trim(),
    status: "APPROVED",
  });
  if (alreadyApproved) {
    return NextResponse.json(
      { error: "This transaction reference has already been verified and allocated." },
      { status: 409 }
    );
  }

  const gw = await resolveFonepayConfigForProperty(
    session.organizationId,
    String(invoice.propertyId),
    false
  );

  // Never auto-mark static QR payment as paid based only on a screenshot!
  const verification = await PaymentVerification.create({
    organizationId: session.organizationId,
    propertyId: invoice.propertyId,
    invoiceId: invoice._id,
    tenantId: invoice.tenantId,
    gatewayConfigId: gw?._id,
    submittedBy: session.userId,
    method: "FONEPAY_STATIC_QR",
    amount: parsed.data.amount,
    transactionReference: parsed.data.transactionReference.trim(),
    screenshotAssetId: parsed.data.screenshotAssetId || undefined,
    notes: parsed.data.notes,
    status: "PENDING_VERIFICATION",
  });

  await AuditLog.create({
    organizationId: session.organizationId,
    actorId: session.userId,
    actorEmail: session.email,
    action: "STATIC_PAYMENT_PROOF_SUBMITTED",
    resource: "PaymentVerification",
    resourceId: String(verification._id),
    metadata: { invoiceId: String(invoice._id), amount: parsed.data.amount },
  });

  return NextResponse.json({ verification }, { status: 201 });
}
