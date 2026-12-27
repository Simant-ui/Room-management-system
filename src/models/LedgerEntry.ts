import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface ILedgerEntry extends Document {
  organizationId: Types.ObjectId;
  journalId: string;
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  description: string;
  referenceType: "INVOICE" | "PAYMENT" | "EXPENSE" | "DEPOSIT" | "ADJUSTMENT";
  referenceId: Types.ObjectId;
  entryDate: Date;
  createdAt: Date;
}

const LedgerEntrySchema = new Schema<ILedgerEntry>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
    journalId: { type: String, required: true, index: true },
    accountCode: { type: String, required: true, index: true },
    accountName: { type: String, required: true },
    debit: { type: Number, default: 0, min: 0 },
    credit: { type: Number, default: 0, min: 0 },
    description: { type: String, required: true },
    referenceType: {
      type: String,
      enum: ["INVOICE", "PAYMENT", "EXPENSE", "DEPOSIT", "ADJUSTMENT"],
      required: true,
    },
    referenceId: { type: Schema.Types.ObjectId, required: true, index: true },
    entryDate: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

LedgerEntrySchema.index({ organizationId: 1, entryDate: -1 });

export const LedgerEntry: Model<ILedgerEntry> =
  mongoose.models.LedgerEntry || mongoose.model<ILedgerEntry>("LedgerEntry", LedgerEntrySchema);
