import crypto from "crypto";

const DEFAULT_BASE_URL =
  "https://merchantapi.fonepay.com/api/merchant/merchantDetailsForThirdParty";

export interface FonepayMerchantCredentials {
  username: string;
  password: string;
  merchantCode: string;
  apiKey: string;
  baseUrl?: string;
}

function getEnvFallbackConfig(): FonepayMerchantCredentials {
  const username = process.env.FONEPAY_USERNAME || "";
  const password = process.env.FONEPAY_PASSWORD || "";
  const merchantCode = process.env.FONEPAY_MERCHANT_CODE || "";
  const apiKey = process.env.FONEPAY_API_KEY || "";
  const baseUrl = (process.env.FONEPAY_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, "");

  if (!username || !password || !merchantCode || !apiKey) {
    throw new Error(
      "Fonepay credentials are not configured for this property owner."
    );
  }

  return { username, password, merchantCode, apiKey, baseUrl };
}

export function generatePrn(): string {
  return `PRN-${Date.now()}-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
}

/**
 * Real HMAC-SHA512 payload signing required by Fonepay as `dataValidation`.
 */
export function signFonepayPayload(secret: string, message: string): string {
  return crypto.createHmac("sha512", secret).update(message, "utf8").digest("hex");
}

export interface FonepayQrResult {
  dynamicQrData: string;
  websocketUrl: string;
  prn: string;
  amount: number;
}

export async function generateDynamicQr(params: {
  amount: number;
  remarks1?: string;
  remarks2?: string;
  credentials?: FonepayMerchantCredentials;
}): Promise<FonepayQrResult> {
  const cfg = params.credentials ?? getEnvFallbackConfig();
  const baseUrl = (cfg.baseUrl || DEFAULT_BASE_URL).replace(/\/$/, "");
  const amountStr = params.amount.toFixed(2);
  const prn = generatePrn();
  const remarks1 = (params.remarks1 || "RentSathi Payment").slice(0, 50);
  const remarks2 = (params.remarks2 || "via Dynamic QR").slice(0, 50);

  const message = `${amountStr},${prn},${cfg.merchantCode},${remarks1},${remarks2}`;
  const dataValidation = signFonepayPayload(cfg.apiKey, message);

  const res = await fetch(`${baseUrl}/thirdPartyDynamicQrDownload`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: amountStr,
      remarks1,
      remarks2,
      prn,
      merchantCode: cfg.merchantCode,
      dataValidation,
      username: cfg.username,
      password: cfg.password,
    }),
  });

  if (!res.ok) {
    throw new Error(`Fonepay QR API error: HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    qrMessage?: string;
    thirdpartyQrWebSocketUrl?: string;
    message?: string;
  };

  if (!data.qrMessage || !data.thirdpartyQrWebSocketUrl) {
    throw new Error(data.message || "Fonepay did not return a dynamic QR payload.");
  }

  return {
    dynamicQrData: data.qrMessage,
    websocketUrl: data.thirdpartyQrWebSocketUrl,
    prn,
    amount: Number(amountStr),
  };
}

export interface FonepayVerifyResult {
  verified: boolean;
  paymentStatus: string;
  raw?: Record<string, unknown>;
}

/**
 * Authoritative REST confirmation against Fonepay.
 * Never rely on WebSocket messages alone as proof of payment.
 */
export async function verifyFonepayTransaction(
  prn: string,
  credentials?: FonepayMerchantCredentials
): Promise<FonepayVerifyResult> {
  const cfg = credentials ?? getEnvFallbackConfig();
  const baseUrl = (cfg.baseUrl || DEFAULT_BASE_URL).replace(/\/$/, "");
  const message = `${prn},${cfg.merchantCode}`;
  const dataValidation = signFonepayPayload(cfg.apiKey, message);

  const res = await fetch(`${baseUrl}/thirdPartyDynamicQrGetStatus`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      prn,
      merchantCode: cfg.merchantCode,
      dataValidation,
      username: cfg.username,
      password: cfg.password,
    }),
  });

  if (!res.ok) {
    throw new Error(`Fonepay status API error: HTTP ${res.status}`);
  }

  const data = (await res.json()) as Record<string, unknown>;
  const paymentStatus = String(data.paymentStatus || "").toLowerCase();
  const verified = ["success", "completed", "paid"].includes(paymentStatus);

  return { verified, paymentStatus, raw: data };
}
