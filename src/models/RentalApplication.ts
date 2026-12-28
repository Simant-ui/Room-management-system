import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IRentalApplication extends Document {
  organizationId: Types.ObjectId;
  listingId: Types.ObjectId;
  propertyId: Types.ObjectId;
  unitId?: Types.ObjectId;
  fullName: string;
  email: string;
  phone: string;
  moveInDate: string;
  rentalMonths: number;
  occupants: number;
  notes: string;
  status:
    | "SUBMITTED"
    | "UNDER_REVIEW"
    | "APPROVED"
    | "REJECTED"
    | "INFO_REQUIRED"
    | "WITHDRAWN"
    | "CONVERTED";
  ownerNotes?: string;
  convertedTenantId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const RentalApplicationSchema = new Schema<IRentalApplication>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
    listingId: { type: Schema.Types.ObjectId, ref: "MarketplaceListing", required: true, index: true },
    propertyId: { type: Schema.Types.ObjectId, ref: "Property", required: true },
    unitId: { type: Schema.Types.ObjectId, ref: "RentalUnit" },
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true, maxlength: 25 },
    moveInDate: { type: String, required: true },
    rentalMonths: { type: Number, default: 6, min: 1, max: 120 },
    occupants: { type: Number, default: 1, min: 1, max: 50 },
    notes: { type: String, default: "", maxlength: 1500 },
    status: {
      type: String,
      enum: ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED", "INFO_REQUIRED", "WITHDRAWN", "CONVERTED"],
      default: "SUBMITTED",
      index: true,
    },
    ownerNotes: { type: String, maxlength: 600 },
    convertedTenantId: { type: Schema.Types.ObjectId, ref: "Tenant" },
  },
  { timestamps: true, collection: "rental_applications" }
);

export const RentalApplication: Model<IRentalApplication> =
  mongoose.models.RentalApplication ||
  mongoose.model<IRentalApplication>("RentalApplication", RentalApplicationSchema);
