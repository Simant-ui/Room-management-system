import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IRentalUnit extends Document {
  organizationId: Types.ObjectId;
  propertyId: Types.ObjectId;
  buildingName?: string;
  floorNumber: number;
  unitNumber: string;
  type: "ROOM" | "FLAT" | "APARTMENT" | "SHOP" | "OFFICE" | "HOSTEL_BED";
  monthlyRent: number;
  occupancyStatus: "OCCUPIED" | "VACANT" | "RESERVED" | "UNDER_MAINTENANCE" | "INACTIVE";
  currentTenantId?: Types.ObjectId;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const RentalUnitSchema = new Schema<IRentalUnit>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
    propertyId: { type: Schema.Types.ObjectId, ref: "Property", required: true, index: true },
    buildingName: { type: String, default: "Main Building", trim: true },
    floorNumber: { type: Number, required: true, default: 1 },
    unitNumber: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["ROOM", "FLAT", "APARTMENT", "SHOP", "OFFICE", "HOSTEL_BED"],
      default: "ROOM",
    },
    monthlyRent: { type: Number, required: true, min: 0 },
    occupancyStatus: {
      type: String,
      enum: ["OCCUPIED", "VACANT", "RESERVED", "UNDER_MAINTENANCE", "INACTIVE"],
      default: "VACANT",
      index: true,
    },
    currentTenantId: { type: Schema.Types.ObjectId, ref: "Tenant" },
    notes: { type: String, maxlength: 500 },
  },
  { timestamps: true, collection: "rental_units" }
);

RentalUnitSchema.index({ organizationId: 1, propertyId: 1, unitNumber: 1 }, { unique: true });

export const RentalUnit: Model<IRentalUnit> =
  mongoose.models.RentalUnit || mongoose.model<IRentalUnit>("RentalUnit", RentalUnitSchema);
