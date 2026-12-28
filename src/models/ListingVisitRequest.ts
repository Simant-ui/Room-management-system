import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IListingVisitRequest extends Document {
  organizationId: Types.ObjectId;
  listingId: Types.ObjectId;
  propertyId: Types.ObjectId;
  unitId?: Types.ObjectId;
  visitorName: string;
  email: string;
  phone: string;
  preferredDate: string;
  preferredTime: string;
  notes: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "RESCHEDULED" | "COMPLETED" | "CANCELLED";
  ownerNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ListingVisitRequestSchema = new Schema<IListingVisitRequest>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
    listingId: { type: Schema.Types.ObjectId, ref: "MarketplaceListing", required: true, index: true },
    propertyId: { type: Schema.Types.ObjectId, ref: "Property", required: true },
    unitId: { type: Schema.Types.ObjectId, ref: "RentalUnit" },
    visitorName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true, maxlength: 25 },
    preferredDate: { type: String, required: true },
    preferredTime: { type: String, required: true },
    notes: { type: String, default: "", maxlength: 1000 },
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED", "RESCHEDULED", "COMPLETED", "CANCELLED"],
      default: "PENDING",
      index: true,
    },
    ownerNotes: { type: String, maxlength: 600 },
  },
  { timestamps: true, collection: "listing_visit_requests" }
);

export const ListingVisitRequest: Model<IListingVisitRequest> =
  mongoose.models.ListingVisitRequest ||
  mongoose.model<IListingVisitRequest>("ListingVisitRequest", ListingVisitRequestSchema);
