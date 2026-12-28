import mongoose, { Schema, Document, Model } from "mongoose";

export interface IMarketplaceSettings extends Document {
  key: string;
  marketplaceEnabled: boolean;
  newListingsEnabled: boolean;
  requireApproval: boolean;
  autoApproveVerifiedOwners: boolean;
  maxListingsPerOwner: number;
  maxImagesPerListing: number;
  listingValidityDays: number;
  allowInquiries: boolean;
  allowVisits: boolean;
  allowApplications: boolean;
  featuredEnabled: boolean;
  featuredPricePerWeekNpr: number;
  showPublicContact: boolean;
  updatedAt: Date;
}

const MarketplaceSettingsSchema = new Schema<IMarketplaceSettings>(
  {
    key: { type: String, default: "default", unique: true },
    marketplaceEnabled: { type: Boolean, default: true },
    newListingsEnabled: { type: Boolean, default: true },
    requireApproval: { type: Boolean, default: true },
    autoApproveVerifiedOwners: { type: Boolean, default: false },
    maxListingsPerOwner: { type: Number, default: 50, min: 1 },
    maxImagesPerListing: { type: Number, default: 10, min: 1, max: 30 },
    listingValidityDays: { type: Number, default: 90, min: 7, max: 365 },
    allowInquiries: { type: Boolean, default: true },
    allowVisits: { type: Boolean, default: true },
    allowApplications: { type: Boolean, default: true },
    featuredEnabled: { type: Boolean, default: true },
    featuredPricePerWeekNpr: { type: Number, default: 500, min: 0 },
    showPublicContact: { type: Boolean, default: true },
  },
  { timestamps: true, collection: "marketplace_settings" }
);

export const MarketplaceSettings: Model<IMarketplaceSettings> =
  mongoose.models.MarketplaceSettings ||
  mongoose.model<IMarketplaceSettings>("MarketplaceSettings", MarketplaceSettingsSchema);

export async function getMarketplaceSettings(): Promise<IMarketplaceSettings> {
  let doc = await MarketplaceSettings.findOne({ key: "default" });
  if (!doc) {
    doc = await MarketplaceSettings.create({ key: "default" });
  }
  return doc;
}
