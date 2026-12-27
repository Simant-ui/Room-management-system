import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { maskSecret } from "@/lib/crypto";
import { PaymentGatewayConfig } from "@/models/PaymentGatewayConfig";

export const dynamic = "force-dynamic";

/**
 * Super Admin Fonepay Oversight:
 * NEVER returns decrypted owner merchant secrets, API passwords, or private keys.
 */
export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });

  await connectDB();
  const [ownerConfigs, platformConfig] = await Promise.all([
    PaymentGatewayConfig.find({ scope: "ORGANIZATION", provider: "FONEPAY" })
      .populate("organizationId", "name slug")
      .sort({ createdAt: -1 })
      .limit(200)
      .lean(),
    PaymentGatewayConfig.findOne({ scope: "PLATFORM", provider: "FONEPAY" }).lean(),
  ]);

  return NextResponse.json(
    {
      ownerConfigs: ownerConfigs.map((c) => ({
        _id: c._id,
        organization: c.organizationId,
        label: c.label,
        mode: c.mode,
        environment: c.environment,
        enabled: c.enabled,
        isDefault: c.isDefault,
        merchantName: c.merchantName,
        merchantCodeMasked: maskSecret(c.merchantCode),
        bankName: c.bankName,
        hasDynamicCredentials: c.hasDynamicCredentials,
        updatedAt: c.updatedAt,
      })),
      platformConfig: platformConfig
        ? {
            _id: platformConfig._id,
            enabled: platformConfig.enabled,
            mode: platformConfig.mode,
            merchantName: platformConfig.merchantName,
            merchantCodeMasked: maskSecret(platformConfig.merchantCode),
            bankName: platformConfig.bankName,
            hasDynamicCredentials: platformConfig.hasDynamicCredentials,
          }
        : null,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
