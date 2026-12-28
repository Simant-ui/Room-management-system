import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IListingReport extends Document {
  listingId: Types.ObjectId;
  organizationId: Types.ObjectId;
  reporterName: string;
  reporterEmail?: string;
  reason: string;
  details: string;
  status: "OPEN" | "REVIEWED" | "DISMISSED" | "ACTIONED";
  adminNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ListingReportSchema = new Schema<IListingReport>(
  {
    listingId: { type: Schema.Types.ObjectId, ref: "MarketplaceListing", required: true, index: true },
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true },
    reporterName: { type: String, required: true, trim: true, maxlength: 120 },
    reporterEmail: { type: String, lowercase: true, trim: true },
    reason: { type: String, required: true, maxlength: 120 },
    details: { type: String, default: "", maxlength: 1000 },
    status: {
      type: String,
      enum: ["OPEN", "REVIEWED", "DISMISSED", "ACTIONED"],
      default: "OPEN",
      index: true,
    },
    adminNotes: { type: String, maxlength: 600 },
  },
  { timestamps: true, collection: "listing_reports" }
);

export const ListingReport: Model<IListingReport> =
  mongoose.models.ListingReport ||
  mongoose.model<IListingReport>("ListingReport", ListingReportSchema);
