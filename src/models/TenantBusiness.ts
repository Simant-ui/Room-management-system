import mongoose, { Schema, Document, Model, Types } from "mongoose";

export const BUSINESS_TYPES = [
  "RETAIL_SHOP",
  "CLOTHING_STORE",
  "RESTAURANT",
  "CAFE",
  "IT_COMPANY",
  "OFFICE",
  "WAREHOUSE",
  "MANUFACTURING",
  "CONSULTANCY",
  "SALON",
  "EDUCATION",
  "OTHER",
] as const;

export type BusinessType = (typeof BUSINESS_TYPES)[number];

export interface ITenantBusiness extends Document {
  userId: Types.ObjectId;
  businessName: string;
  businessType: BusinessType;
  registrationNumber?: string;
  panNumber?: string;
  vatNumber?: string;
  email?: string;
  phone?: string;
  address?: string;
  description?: string;
  assignedTenantIds: Types.ObjectId[];
  status: "ACTIVE" | "ARCHIVED";
  createdAt: Date;
  updatedAt: Date;
}

const TenantBusinessSchema = new Schema<ITenantBusiness>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    businessName: { type: String, required: true, trim: true, maxlength: 140 },
    businessType: { type: String, enum: BUSINESS_TYPES, default: "OTHER" },
    registrationNumber: { type: String, trim: true, maxlength: 60 },
    panNumber: { type: String, trim: true, maxlength: 40 },
    vatNumber: { type: String, trim: true, maxlength: 40 },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, trim: true, maxlength: 30 },
    address: { type: String, trim: true, maxlength: 240 },
    description: { type: String, trim: true, maxlength: 600 },
    assignedTenantIds: { type: [{ type: Schema.Types.ObjectId, ref: "Tenant" }], default: [] },
    status: { type: String, enum: ["ACTIVE", "ARCHIVED"], default: "ACTIVE", index: true },
  },
  { timestamps: true, collection: "tenant_businesses" }
);

TenantBusinessSchema.index({ userId: 1, status: 1 });

export const TenantBusiness: Model<ITenantBusiness> =
  mongoose.models.TenantBusiness ||
  mongoose.model<ITenantBusiness>("TenantBusiness", TenantBusinessSchema);
