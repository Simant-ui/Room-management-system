import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IOwnerApplication extends Document {
  applicationNumber: string;
  fullName: string;
  email: string;
  phone: string;
  province?: string;
  district?: string;
  municipality?: string;
  address: string;
  businessName: string;
  businessType: "INDIVIDUAL" | "COMPANY";
  panNumber?: string;
  propertyName?: string;
  propertyType: string;
  estimatedUnits: number;
  emailVerified: boolean;
  registrationCode?: string;
  status: "PENDING_APPROVAL" | "APPROVED" | "REJECTED";
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  rejectionReason?: string;
  approvedUserId?: Types.ObjectId;
  approvedOrganizationId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const OwnerApplicationSchema = new Schema<IOwnerApplication>(
  {
    applicationNumber: { type: String, required: true, unique: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true },
    province: { type: String, trim: true },
    district: { type: String, trim: true },
    municipality: { type: String, trim: true },
    address: { type: String, required: true, trim: true },
    businessName: { type: String, required: true, trim: true },
    businessType: { type: String, enum: ["INDIVIDUAL", "COMPANY"], default: "INDIVIDUAL" },
    panNumber: { type: String, trim: true },
    propertyName: { type: String, trim: true },
    propertyType: { type: String, default: "APARTMENT" },
    estimatedUnits: { type: Number, default: 1, min: 1 },
    emailVerified: { type: Boolean, default: false },
    registrationCode: { type: String, uppercase: true, trim: true },
    status: {
      type: String,
      enum: ["PENDING_APPROVAL", "APPROVED", "REJECTED"],
      default: "PENDING_APPROVAL",
      index: true,
    },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
    rejectionReason: { type: String, maxlength: 500 },
    approvedUserId: { type: Schema.Types.ObjectId, ref: "User" },
    approvedOrganizationId: { type: Schema.Types.ObjectId, ref: "Organization" },
  },
  { timestamps: true, collection: "owner_applications" }
);

export const OwnerApplication: Model<IOwnerApplication> =
  mongoose.models.OwnerApplication ||
  mongoose.model<IOwnerApplication>("OwnerApplication", OwnerApplicationSchema);
