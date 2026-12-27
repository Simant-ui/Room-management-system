import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { encryptSecret, maskSecret } from "@/lib/crypto";
import { PaymentGatewayConfig } from "@/models/PaymentGatewayConfig";
import { PropertyPaymentConfig } from "@/models/PropertyPaymentConfig";
import { AuditLog } from "@/models/AuditLog";

const configSchema = z.object({
  id: z.string().optional(),
  label: z.string().min(2).max(80).default("Primary Fonepay"),
  mode: z.enum(["STATIC_QR", "DYNAMIC_QR"]).default("STATIC_QR"),
  environment: z.enum(["SANDBOX", "PRODUCTION"]).default("PRODUCTION"),
  enabled: z.boolean().default(true),
  isDefault: z.boolean().default(false),
  merchantName: z.string().min(2).max(120),
  merchantCode: z.string().max(80).optional(),
  merchantId: z.string().max(80).optional(),
  bankName: z.string().max(120).optional(),
  accountHolderName: z.string().max(120).optional(),
  accountReference: z.string().max(80).optional(),
  qrImageAssetId: z.string().optional(),
  qrImageUrl: z.string().optional(),
  paymentInstructions: z.string().max(1000).optional(),
  // Optional dynamic QR credentials (encrypted at rest, never returned)
  username: z.string().optional(),
  password: z.string().optional(),
  apiKey: z.string().optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session || !session.organizationId || session.role === "TENANT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await connectDB();
  const [configs, assignments] = await Promise.all([
    PaymentGatewayConfig.find({
      scope: "ORGANIZATION",
      organizationId: session.organizationId,
      provider: "FONEPAY",
    })
      .sort({ isDefault: -1, createdAt: -1 })
      .lean(),
    PropertyPaymentConfig.find({ organizationId: session.organizationId }).lean(),
  ]);

  const sanitized = configs.map((c) => ({
    ...c,
    merchantCodeMasked: maskSecret(c.merchantCode),
    accountReferenceMasked: maskSecret(c.accountReference),
    encryptedCredentials: undefined,
  }));

  return NextResponse.json(
    { configs: sanitized, assignments },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId || !["OWNER", "MANAGER"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = configSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid configuration", details: parsed.error.flatten() }, { status: 400 });
  }

  await connectDB();
  const data = parsed.data;

  if (data.isDefault) {
    await PaymentGatewayConfig.updateMany(
      { scope: "ORGANIZATION", organizationId: session.organizationId, provider: "FONEPAY" },
      { $set: { isDefault: false } }
    );
  }

  let encryptedCredentials: string | undefined;
  let hasDynamicCredentials = false;
  if (data.username && data.password && data.merchantCode && data.apiKey) {
    encryptedCredentials = encryptSecret(
      JSON.stringify({
        username: data.username,
        password: data.password,
        merchantCode: data.merchantCode,
        apiKey: data.apiKey,
      })
    );
    hasDynamicCredentials = true;
  }

  const updateFields: Record<string, unknown> = {
    scope: "ORGANIZATION",
    organizationId: session.organizationId,
    provider: "FONEPAY",
    label: data.label,
    mode: data.mode,
    environment: data.environment,
    enabled: data.enabled,
    isDefault: data.isDefault,
    merchantName: data.merchantName,
    merchantCode: data.merchantCode,
    merchantId: data.merchantId,
    bankName: data.bankName,
    accountHolderName: data.accountHolderName,
    accountReference: data.accountReference,
    qrImageAssetId: data.qrImageAssetId || undefined,
    qrImageUrl: data.qrImageUrl || undefined,
    paymentInstructions: data.paymentInstructions,
  };

  if (encryptedCredentials) {
    updateFields.encryptedCredentials = encryptedCredentials;
    updateFields.hasDynamicCredentials = hasDynamicCredentials;
  }

  let config;
  if (data.id) {
    config = await PaymentGatewayConfig.findOneAndUpdate(
      { _id: data.id, scope: "ORGANIZATION", organizationId: session.organizationId },
      { $set: updateFields },
      { new: true }
    ).lean();
    if (!config) {
      return NextResponse.json({ error: "Configuration not found" }, { status: 404 });
    }
  } else {
    config = await PaymentGatewayConfig.create(updateFields);
  }

  await AuditLog.create({
    organizationId: session.organizationId,
    actorId: session.userId,
    actorEmail: session.email,
    action: data.id ? "FONEPAY_CONFIG_UPDATED" : "FONEPAY_CONFIG_CREATED",
    resource: "PaymentGatewayConfig",
    resourceId: String(config._id),
    metadata: { mode: data.mode, environment: data.environment, enabled: data.enabled },
  });

  return NextResponse.json(
    {
      config: {
        _id: config._id,
        label: config.label,
        mode: config.mode,
        environment: config.environment,
        enabled: config.enabled,
        isDefault: config.isDefault,
        merchantName: config.merchantName,
        merchantCodeMasked: maskSecret(config.merchantCode),
        bankName: config.bankName,
        accountHolderName: config.accountHolderName,
        qrImageUrl: config.qrImageUrl,
        hasDynamicCredentials: config.hasDynamicCredentials,
      },
    },
    { status: data.id ? 200 : 201 }
  );
}
