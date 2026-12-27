import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IProperty extends Document {
  organizationId: Types.ObjectId;
  name: string;
  address: string;
  city: string;
  type: "APARTMENT" | "HOUSE" | "COMMERCIAL" | "HOSTEL" | "FLAT";
  description?: string;
  totalUnits: number;
  occupiedUnits: number;
  isListedOnMarketplace: boolean;
  monthlyRentFrom?: number;
  imageKeys: string[];
  createdAt: Date;
  updatedAt: Date;
}

const PropertySchema = new Schema<IProperty>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
    name: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, default: "Kathmandu", index: true },
    type: {
      type: String,
      enum: ["APARTMENT", "HOUSE", "COMMERCIAL", "HOSTEL", "FLAT"],
      default: "APARTMENT",
    },
    description: { type: String, maxlength: 1000 },
    totalUnits: { type: Number, default: 1, min: 0 },
    occupiedUnits: { type: Number, default: 0, min: 0 },
    isListedOnMarketplace: { type: Boolean, default: false, index: true },
    monthlyRentFrom: { type: Number, min: 0 },
    imageKeys: { type: [String], default: [] },
  },
  { timestamps: true }
);

PropertySchema.index({ organizationId: 1, name: 1 });
PropertySchema.index({ isListedOnMarketplace: 1, city: 1 });

export const Property: Model<IProperty> =
  mongoose.models.Property || mongoose.model<IProperty>("Property", PropertySchema);
