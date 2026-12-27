import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IRentalAgreement extends Document {
  organizationId: Types.ObjectId;
  propertyId: Types.ObjectId;
  unitNumber: string;
  tenantId: Types.ObjectId;
  agreementNumber: string;
  language: "EN" | "NE";
  startDate: Date;
  endDate: Date;
  monthlyRent: number;
  securityDeposit: number;
  paymentDueDay: number;
  noticePeriodDays: number;
  annualIncrementPercent: number;
  terms?: string;
  status: "ACTIVE" | "EXPIRED" | "TERMINATED" | "RENEWED";
  version: number;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const RentalAgreementSchema = new Schema<IRentalAgreement>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
    propertyId: { type: Schema.Types.ObjectId, ref: "Property", required: true, index: true },
    unitNumber: { type: String, required: true, trim: true },
    tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", required: true, index: true },
    agreementNumber: { type: String, required: true, unique: true },
    language: { type: String, enum: ["EN", "NE"], default: "EN" },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    monthlyRent: { type: Number, required: true, min: 0 },
    securityDeposit: { type: Number, default: 0, min: 0 },
    paymentDueDay: { type: Number, default: 5, min: 1, max: 28 },
    noticePeriodDays: { type: Number, default: 30, min: 0 },
    annualIncrementPercent: { type: Number, default: 0, min: 0, max: 100 },
    terms: { type: String, maxlength: 5000 },
    status: {
      type: String,
      enum: ["ACTIVE", "EXPIRED", "TERMINATED", "RENEWED"],
      default: "ACTIVE",
      index: true,
    },
    version: { type: Number, default: 1 },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true, collection: "rental_agreements" }
);

RentalAgreementSchema.index({ organizationId: 1, propertyId: 1, unitNumber: 1, status: 1 });

export const RentalAgreement: Model<IRentalAgreement> =
  mongoose.models.RentalAgreement ||
  mongoose.model<IRentalAgreement>("RentalAgreement", RentalAgreementSchema);
