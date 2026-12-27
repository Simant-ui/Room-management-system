import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IFonepayTransaction extends Document {
  organizationId: Types.ObjectId;
  invoiceId: Types.ObjectId;
  gatewayConfigId?: Types.ObjectId;
  initiatedBy: Types.ObjectId;
  prn: string;
  amount: number;
  status: "PENDING" | "VERIFIED" | "FAILED" | "EXPIRED";
  paymentId?: Types.ObjectId;
  providerStatus?: string;
  verifiedAt?: Date;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const FonepayTransactionSchema = new Schema<IFonepayTransaction>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
    invoiceId: { type: Schema.Types.ObjectId, ref: "Invoice", required: true, index: true },
    gatewayConfigId: { type: Schema.Types.ObjectId, ref: "PaymentGatewayConfig" },
    initiatedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    prn: { type: String, required: true, unique: true, index: true },
    amount: { type: Number, required: true, min: 0.01 },
    status: {
      type: String,
      enum: ["PENDING", "VERIFIED", "FAILED", "EXPIRED"],
      default: "PENDING",
      index: true,
    },
    paymentId: { type: Schema.Types.ObjectId, ref: "Payment" },
    providerStatus: { type: String },
    verifiedAt: { type: Date },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

export const FonepayTransaction: Model<IFonepayTransaction> =
  mongoose.models.FonepayTransaction ||
  mongoose.model<IFonepayTransaction>("FonepayTransaction", FonepayTransactionSchema);
