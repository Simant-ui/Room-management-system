import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IPaymentVerification extends Document {
  organizationId: Types.ObjectId;
  propertyId: Types.ObjectId;
  invoiceId: Types.ObjectId;
  tenantId: Types.ObjectId;
  gatewayConfigId?: Types.ObjectId;
  submittedBy: Types.ObjectId;
  method: "FONEPAY_STATIC_QR" | "BANK_TRANSFER";
  amount: number;
  transactionReference: string;
  screenshotAssetId?: Types.ObjectId;
  notes?: string;
  status: "PENDING_VERIFICATION" | "APPROVED" | "REJECTED";
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  rejectionReason?: string;
  paymentId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentVerificationSchema = new Schema<IPaymentVerification>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
    propertyId: { type: Schema.Types.ObjectId, ref: "Property", required: true },
    invoiceId: { type: Schema.Types.ObjectId, ref: "Invoice", required: true, index: true },
    tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
    gatewayConfigId: { type: Schema.Types.ObjectId, ref: "PaymentGatewayConfig" },
    submittedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    method: { type: String, enum: ["FONEPAY_STATIC_QR", "BANK_TRANSFER"], default: "FONEPAY_STATIC_QR" },
    amount: { type: Number, required: true, min: 0.01 },
    transactionReference: { type: String, required: true, trim: true },
    screenshotAssetId: { type: Schema.Types.ObjectId, ref: "FileAsset" },
    notes: { type: String, maxlength: 500 },
    status: {
      type: String,
      enum: ["PENDING_VERIFICATION", "APPROVED", "REJECTED"],
      default: "PENDING_VERIFICATION",
      index: true,
    },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
    rejectionReason: { type: String, maxlength: 500 },
    paymentId: { type: Schema.Types.ObjectId, ref: "Payment" },
  },
  { timestamps: true, collection: "payment_verifications" }
);

// Prevent the same bank transaction reference from being approved twice inside an org
PaymentVerificationSchema.index(
  { organizationId: 1, transactionReference: 1 },
  { unique: true, partialFilterExpression: { status: "APPROVED" } }
);

export const PaymentVerification: Model<IPaymentVerification> =
  mongoose.models.PaymentVerification ||
  mongoose.model<IPaymentVerification>("PaymentVerification", PaymentVerificationSchema);
