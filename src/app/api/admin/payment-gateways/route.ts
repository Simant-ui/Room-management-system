import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { encryptSecret, maskSecret } from "@/lib/crypto";
import { PaymentGatewayConfig } from "@/models/PaymentGatewayConfig";

const platformSchema = z.object({
  enabled: z.boolean().default(true),
  mode: z.enum(["STATIC_QR", "DYNAMIC_QR"]).default("STATIC_QR"),
  merchantName: z.string().min(2).max(120),
  merchantCode: z.string().optional(),
  bankName: z.string().optional(),
  accountHolderName: z.string().optional(),
  qrImageUrl: z.string().optional(),
  paymentInstructions: z.string().max(1000).optional(),
  username: z.string().optional(),
  password: z.string().optional(),
  apiKey: z.string().optional(),
});

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });
  }

  await connectDB();
  const config = await PaymentGatewayConfig.findOne({ scope: "PLATFORM", provider: "FONEPAY" }).lean();
  if (!config) return NextResponse.json({ config: null });

  return NextResponse.json({
    config: {
      ...config,
      merchantCodeMasked: maskSecret(config.merchantCode),
      encryptedCredentials: undefined,
    },
  });
}

export async function POST(req: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });
  }

  const parsed = platformSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid platform config", details: parsed.error.flatten() }, { status: 400 });
  }

  await connectDB();
  const update: Record<string, unknown> = {
    scope: "PLATFORM",
    provider: "FONEPAY",
    label: "RentSathi Platform Subscriptions",
    enabled: parsed.data.enabled,
    mode: parsed.data.mode,
    merchantName: parsed.data.merchantName,
    merchantCode: parsed.data.merchantCode,
    bankName: parsed.data.bankName,
    accountHolderName: parsed.data.accountHolderName,
    qrImageUrl: parsed.data.qrImageUrl,
    paymentInstructions: parsed.data.paymentInstructions,
  };

  if (parsed.data.username && parsed.data.password && parsed.data.merchantCode && parsed.data.apiKey) {
    update.encryptedCredentials = encryptSecret(
      JSON.stringify({
        username: parsed.data.username,
        password: parsed.data.password,
        merchantCode: parsed.data.merchantCode,
        apiKey: parsed.data.apiKey,
      })
    );
    update.hasDynamicCredentials = true;
  }

  const config = await PaymentGatewayConfig.findOneAndUpdate(
    { scope: "PLATFORM", provider: "FONEPAY" },
    { $set: update },
    { upsert: true, new: true }
  ).lean();

  return NextResponse.json({
    config: {
      _id: config._id,
      enabled: config.enabled,
      mode: config.mode,
      merchantName: config.merchantName,
      merchantCodeMasked: maskSecret(config.merchantCode),
      hasDynamicCredentials: config.hasDynamicCredentials,
    },
  });
}
