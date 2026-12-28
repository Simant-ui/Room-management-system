import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Invoice } from "@/models/Invoice";
import { Tenant } from "@/models/Tenant";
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
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = proofSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid payment amount and transaction reference." },
      { status: 400 }
    );
  }

  await connectDB();

  let invoice = null;
  if (session.role === "TENANT") {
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
      _id: parsed.data.invoiceId,
      tenantId: { $in: tenantIds },
      status: { $nin: ["DRAFT", "VOID"] },
    }).lean();
  } else if (session.organizationId) {
    invoice = await Invoice.findOne({
      _id: parsed.data.invoiceId,
      organizationId: session.organizationId,
    }).lean();
  } else {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  const invoiceOrgId = String(invoice.organizationId);

  // Prevent reusing an already-approved bank transaction reference within the owner's organization
  const alreadyApproved = await PaymentVerification.exists({
    organizationId: invoiceOrgId,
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
    invoiceOrgId,
    String(invoice.propertyId),
    false
  );

  // Never auto-mark static QR payment as paid based only on a screenshot!
  const verification = await PaymentVerification.create({
    organizationId: invoiceOrgId,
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
    organizationId: invoiceOrgId,
    actorId: session.userId,
    actorEmail: session.email,
    action: "STATIC_PAYMENT_PROOF_SUBMITTED",
    resource: "PaymentVerification",
    resourceId: String(verification._id),
    metadata: { invoiceId: String(invoice._id), amount: parsed.data.amount },
  });

  return NextResponse.json({ verification }, { status: 201 });
}
