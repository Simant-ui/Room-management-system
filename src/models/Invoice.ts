import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IInvoiceLineItem {
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

export interface IInvoice extends Document {
  organizationId: Types.ObjectId;
  propertyId: Types.ObjectId;
  tenantId: Types.ObjectId;
  invoiceNumber: string;
  billingMonth: string; // e.g. "2026-12"
  calendarType: "AD" | "BS";
  nepaliMonthLabel?: string;
  invoiceDate: Date;
  dueDate: Date;
  rentAmount: number;
  electricityPrevious?: number;
  electricityCurrent?: number;
  electricityRate?: number;
  electricityUnits: number;
  electricityAmount: number;
  waterAmount: number;
  internetAmount: number;
  garbageAmount: number;
  parkingAmount: number;
  maintenanceAmount: number;
  lateFeeAmount: number;
  discountAmount: number;
  discountReason?: string;
  customItems: IInvoiceLineItem[];
  previousBalance: number;
  subtotal: number;
  totalAmount: number;
  paidAmount: number;
  notes?: string;
  status: "DRAFT" | "UNPAID" | "PARTIAL" | "PAID" | "OVERDUE" | "VOID";
  pdfStorageKey?: string;
  idempotencyKey: string;
  createdAt: Date;
  updatedAt: Date;
}

const InvoiceLineItemSchema = new Schema<IInvoiceLineItem>(
  {
    description: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0 },
    rate: { type: Number, required: true, min: 0 },
    amount: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const InvoiceSchema = new Schema<IInvoice>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
    propertyId: { type: Schema.Types.ObjectId, ref: "Property", required: true },
    tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", required: true, index: true },
    invoiceNumber: { type: String, required: true, unique: true },
    billingMonth: { type: String, required: true, index: true },
    calendarType: { type: String, enum: ["AD", "BS"], default: "AD" },
    nepaliMonthLabel: { type: String },
    invoiceDate: { type: Date, default: Date.now },
    dueDate: { type: Date, required: true },
    rentAmount: { type: Number, required: true, min: 0 },
    electricityPrevious: { type: Number },
    electricityCurrent: { type: Number },
    electricityRate: { type: Number },
    electricityUnits: { type: Number, default: 0, min: 0 },
    electricityAmount: { type: Number, default: 0, min: 0 },
    waterAmount: { type: Number, default: 0, min: 0 },
    internetAmount: { type: Number, default: 0, min: 0 },
    garbageAmount: { type: Number, default: 0, min: 0 },
    parkingAmount: { type: Number, default: 0, min: 0 },
    maintenanceAmount: { type: Number, default: 0, min: 0 },
    lateFeeAmount: { type: Number, default: 0, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    discountReason: { type: String, maxlength: 300 },
    customItems: { type: [InvoiceLineItemSchema], default: [] },
    previousBalance: { type: Number, default: 0 },
    subtotal: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    notes: { type: String, maxlength: 1000 },
    status: {
      type: String,
      enum: ["DRAFT", "UNPAID", "PARTIAL", "PAID", "OVERDUE", "VOID"],
      default: "UNPAID",
      index: true,
    },
    pdfStorageKey: { type: String },
    idempotencyKey: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);

// Guarantees no duplicate invoice for the same tenant and billing month
InvoiceSchema.index({ organizationId: 1, tenantId: 1, billingMonth: 1 }, { unique: true });

export const Invoice: Model<IInvoice> =
  mongoose.models.Invoice || mongoose.model<IInvoice>("Invoice", InvoiceSchema);
