import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IPayment extends Document {
  organizationId: Types.ObjectId;
  invoiceId: Types.ObjectId;
  tenantId: Types.ObjectId;
  receiptNumber: string;
  amount: number;
  method: "CASH" | "BANK_TRANSFER" | "ESEWA" | "KHALTI" | "FONEPAY" | "CHEQUE";
  reference?: string;
  notes?: string;
  proofStorageKey?: string;
  paidAt: Date;
  recordedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
    invoiceId: { type: Schema.Types.ObjectId, ref: "Invoice", required: true, index: true },
    tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", required: true, index: true },
    receiptNumber: { type: String, required: true, unique: true },
    amount: { type: Number, required: true, min: 0.01 },
    method: {
      type: String,
      enum: ["CASH", "BANK_TRANSFER", "ESEWA", "KHALTI", "FONEPAY", "CHEQUE"],
      default: "CASH",
    },
    reference: { type: String, trim: true },
    notes: { type: String, maxlength: 500 },
    proofStorageKey: { type: String },
    paidAt: { type: Date, default: Date.now, index: true },
    recordedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export const Payment: Model<IPayment> =
  mongoose.models.Payment || mongoose.model<IPayment>("Payment", PaymentSchema);
