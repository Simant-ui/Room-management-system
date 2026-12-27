import { connectDB } from "@/lib/db";
import { decryptSecret } from "@/lib/crypto";
import { PaymentGatewayConfig, type IPaymentGatewayConfig } from "@/models/PaymentGatewayConfig";
import { PropertyPaymentConfig } from "@/models/PropertyPaymentConfig";

export interface FonepayCredentials {
  username: string;
  password: string;
  merchantCode: string;
  apiKey: string;
  baseUrl?: string;
}

/**
 * Resolves the active Fonepay configuration for a property:
 * 1) Property-specific assignment (PropertyPaymentConfig)
 * 2) Organization default enabled config
 * 3) First enabled org config
 * NEVER falls back to another organization's config.
 */
export async function resolveFonepayConfigForProperty(
  organizationId: string,
  propertyId: string,
  includeEncryptedSecrets = false
): Promise<IPaymentGatewayConfig | null> {
  await connectDB();

  const mapping = await PropertyPaymentConfig.findOne({ organizationId, propertyId }).lean();
  const selectFields = includeEncryptedSecrets ? "+encryptedCredentials" : "";

  if (mapping) {
    const mapped = await PaymentGatewayConfig.findOne({
      _id: mapping.gatewayConfigId,
      organizationId,
      enabled: true,
    })
      .select(selectFields)
      .exec();
    if (mapped) return mapped;
  }

  const defaultCfg = await PaymentGatewayConfig.findOne({
    scope: "ORGANIZATION",
    organizationId,
    provider: "FONEPAY",
    enabled: true,
    isDefault: true,
  })
    .select(selectFields)
    .exec();
  if (defaultCfg) return defaultCfg;

  return PaymentGatewayConfig.findOne({
    scope: "ORGANIZATION",
    organizationId,
    provider: "FONEPAY",
    enabled: true,
  })
    .sort({ createdAt: -1 })
    .select(selectFields)
    .exec();
}

export function extractDecryptedFonepayCredentials(
  config: IPaymentGatewayConfig
): FonepayCredentials {
  if (!config.encryptedCredentials) {
    throw new Error("Dynamic QR credentials are not configured for this property owner.");
  }
  const raw = decryptSecret(config.encryptedCredentials);
  const parsed = JSON.parse(raw) as Partial<FonepayCredentials>;
  if (!parsed.username || !parsed.password || !parsed.merchantCode || !parsed.apiKey) {
    throw new Error("Incomplete Fonepay merchant credentials stored.");
  }
  return {
    username: parsed.username,
    password: parsed.password,
    merchantCode: parsed.merchantCode,
    apiKey: parsed.apiKey,
    baseUrl:
      config.environment === "SANDBOX"
        ? "https://dev-merchantapi.fonepay.com/api/merchant/merchantDetailsForThirdParty"
        : "https://merchantapi.fonepay.com/api/merchant/merchantDetailsForThirdParty",
  };
}
