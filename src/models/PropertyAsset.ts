import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IPropertyAsset extends Document {
  organizationId: Types.ObjectId;
  propertyId: Types.ObjectId;
  unitNumber?: string;
  assetCode: string;
  name: string;
  category: string;
  purchaseDate?: Date;
  purchaseCost?: number;
  condition: "EXCELLENT" | "GOOD" | "FAIR" | "NEEDS_REPAIR" | "DISPOSED";
  warrantyExpiresAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const PropertyAssetSchema = new Schema<IPropertyAsset>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
    propertyId: { type: Schema.Types.ObjectId, ref: "Property", required: true, index: true },
    unitNumber: { type: String, trim: true },
    assetCode: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, default: "FURNITURE", trim: true },
    purchaseDate: { type: Date },
    purchaseCost: { type: Number, min: 0 },
    condition: {
      type: String,
      enum: ["EXCELLENT", "GOOD", "FAIR", "NEEDS_REPAIR", "DISPOSED"],
      default: "GOOD",
    },
    warrantyExpiresAt: { type: Date },
    notes: { type: String, maxlength: 500 },
  },
  { timestamps: true, collection: "property_assets" }
);

PropertyAssetSchema.index({ organizationId: 1, assetCode: 1 }, { unique: true });

export const PropertyAsset: Model<IPropertyAsset> =
  mongoose.models.PropertyAsset ||
  mongoose.model<IPropertyAsset>("PropertyAsset", PropertyAssetSchema);
