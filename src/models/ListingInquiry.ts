import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IListingInquiry extends Document {
  organizationId: Types.ObjectId;
  propertyId: Types.ObjectId;
  listingId?: Types.ObjectId;
  name: string;
  email: string;
  phone: string;
  moveInDate?: string;
  inquiryType: "INQUIRY" | "VISIT_REQUEST";
  message: string;
  status: "NEW" | "CONTACTED" | "CLOSED";
  ownerReply?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ListingInquirySchema = new Schema<IListingInquiry>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
    propertyId: { type: Schema.Types.ObjectId, ref: "Property", required: true, index: true },
    listingId: { type: Schema.Types.ObjectId, ref: "MarketplaceListing", index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true, maxlength: 25 },
    moveInDate: { type: String },
    inquiryType: { type: String, enum: ["INQUIRY", "VISIT_REQUEST"], default: "INQUIRY" },
    message: { type: String, required: true, maxlength: 1500 },
    status: { type: String, enum: ["NEW", "CONTACTED", "CLOSED"], default: "NEW", index: true },
    ownerReply: { type: String, maxlength: 1000 },
  },
  { timestamps: true, collection: "listing_inquiries" }
);

export const ListingInquiry: Model<IListingInquiry> =
  mongoose.models.ListingInquiry ||
  mongoose.model<IListingInquiry>("ListingInquiry", ListingInquirySchema);
