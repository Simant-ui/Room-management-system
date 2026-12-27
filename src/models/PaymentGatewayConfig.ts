import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IPaymentGatewayConfig extends Document {
  scope: "ORGANIZATION" | "PLATFORM";
  organizationId?: Types.ObjectId;
  provider: "FONEPAY";
  label: string;
  mode: "STATIC_QR" | "DYNAMIC_QR";
  environment: "SANDBOX" | "PRODUCTION";
  enabled: boolean;
  isDefault: boolean;
  merchantName: string;
  merchantCode?: string;
  merchantId?: string;
  bankName?: string;
  accountHolderName?: string;
  accountReference?: string;
  qrImageAssetId?: Types.ObjectId;
  qrImageUrl?: string;
  paymentInstructions?: string;
  // AES-256-GCM encrypted JSON: { username, password, merchantCode, apiKey }
  encryptedCredentials?: string;
  hasDynamicCredentials: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentGatewayConfigSchema = new Schema<IPaymentGatewayConfig>(
  {
    scope: { type: String, enum: ["ORGANIZATION", "PLATFORM"], default: "ORGANIZATION", index: true },
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", index: true },
    provider: { type: String, enum: ["FONEPAY"], default: "FONEPAY", index: true },
    label: { type: String, required: true, trim: true, default: "Primary Fonepay" },
    mode: { type: String, enum: ["STATIC_QR", "DYNAMIC_QR"], default: "STATIC_QR" },
    environment: { type: String, enum: ["SANDBOX", "PRODUCTION"], default: "PRODUCTION" },
    enabled: { type: Boolean, default: true },
    isDefault: { type: Boolean, default: false },
    merchantName: { type: String, required: true, trim: true },
    merchantCode: { type: String, trim: true },
    merchantId: { type: String, trim: true },
    bankName: { type: String, trim: true },
    accountHolderName: { type: String, trim: true },
    accountReference: { type: String, trim: true },
    qrImageAssetId: { type: Schema.Types.ObjectId, ref: "FileAsset" },
    qrImageUrl: { type: String },
    paymentInstructions: { type: String, maxlength: 1000 },
    encryptedCredentials: { type: String, select: false },
    hasDynamicCredentials: { type: Boolean, default: false },
  },
  { timestamps: true, collection: "payment_gateway_configs" }
);

PaymentGatewayConfigSchema.index({ organizationId: 1, provider: 1, isDefault: 1 });

export const PaymentGatewayConfig: Model<IPaymentGatewayConfig> =
  mongoose.models.PaymentGatewayConfig ||
  mongoose.model<IPaymentGatewayConfig>("PaymentGatewayConfig", PaymentGatewayConfigSchema);
