import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface ITenant extends Document {
  organizationId: Types.ObjectId;
  propertyId: Types.ObjectId;
  userId?: Types.ObjectId;
  fullName: string;
  email?: string;
  phone: string;
  unitNumber: string;
  monthlyRent: number;
  securityDeposit: number;
  electricityRatePerUnit: number;
  lastMeterReading: number;
  status: "ACTIVE" | "MOVED_OUT" | "NOTICE";
  leaseStart: Date;
  leaseEnd?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const TenantSchema = new Schema<ITenant>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
    propertyId: { type: Schema.Types.ObjectId, ref: "Property", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    unitNumber: { type: String, required: true, trim: true },
    monthlyRent: { type: Number, required: true, min: 0 },
    securityDeposit: { type: Number, default: 0, min: 0 },
    electricityRatePerUnit: { type: Number, default: 12, min: 0 },
    lastMeterReading: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ["ACTIVE", "MOVED_OUT", "NOTICE"], default: "ACTIVE", index: true },
    leaseStart: { type: Date, default: Date.now },
    leaseEnd: { type: Date },
  },
  { timestamps: true }
);

TenantSchema.index({ organizationId: 1, propertyId: 1, unitNumber: 1 });

export const Tenant: Model<ITenant> =
  mongoose.models.Tenant || mongoose.model<ITenant>("Tenant", TenantSchema);
