import mongoose, { Schema, Document, Model, Types } from "mongoose";

export const LISTING_CATEGORIES = [
  "SINGLE_ROOM",
  "DOUBLE_ROOM",
  "FLAT",
  "APARTMENT",
  "HOUSE",
  "SHOP",
  "SHUTTER",
  "OFFICE",
  "HOSTEL",
  "HOSTEL_BED",
  "WAREHOUSE",
  "PARKING",
  "COMMERCIAL",
  "OTHER",
] as const;

export type ListingCategory = (typeof LISTING_CATEGORIES)[number];

export const LISTING_STATUSES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "CORRECTION_REQUIRED",
  "APPROVED",
  "PUBLISHED",
  "REJECTED",
  "UNPUBLISHED",
  "SUSPENDED",
  "EXPIRED",
  "RENTED",
  "ARCHIVED",
] as const;

export type ListingStatus = (typeof LISTING_STATUSES)[number];

export const LISTING_FACILITIES = [
  "WIFI",
  "WATER_SUPPLY",
  "ELECTRICITY",
  "ATTACHED_BATHROOM",
  "SEPARATE_KITCHEN",
  "PARKING",
  "CCTV",
  "SECURITY",
  "BALCONY",
  "LIFT",
  "GARDEN",
  "AC",
  "PET_FRIENDLY",
  "ROAD_ACCESS",
  "BACKUP_POWER",
] as const;

export interface IMarketplaceListing extends Document {
  organizationId: Types.ObjectId;
  ownerId: Types.ObjectId;
  propertyId: Types.ObjectId;
  unitId?: Types.ObjectId;
  slug: string;
  title: string;
  category: ListingCategory;
  description: string;
  highlights: string[];

  monthlyRent: number;
  securityDeposit: number;
  negotiable: boolean;
  minRentalMonths: number;
  includedCharges: string;
  additionalCharges: string;

  province: string;
  district: string;
  municipality: string;
  wardNumber: string;
  localArea: string;
  publicAddress: string;
  mapUrl?: string;

  bedrooms: number;
  bathrooms: number;
  kitchens: number;
  areaSqFt?: number;
  floorNumber: number;
  furnishing: "UNFURNISHED" | "SEMI_FURNISHED" | "FULLY_FURNISHED";
  maxOccupants?: number;
  parkingAvailable: boolean;

  facilities: string[];
  imageKeys: string[];
  coverImageKey?: string;
  videoUrl?: string;

  availableFrom: Date;
  houseRules: string;
  utilityNotes: string;
  visitSchedule: string;

  contactName: string;
  contactPhone: string;
  contactEmail?: string;
  preferredContact: "PHONE" | "EMAIL" | "WHATSAPP" | "INQUIRY";

  listingStatus: ListingStatus;
  verificationStatus: "UNVERIFIED" | "VERIFIED";
  isFeatured: boolean;
  featuredRequested: boolean;
  featuredUntil?: Date;

  rejectionReason?: string;
  adminNotes?: string;
  approvedBy?: Types.ObjectId;
  approvedAt?: Date;
  publishedAt?: Date;
  expiresAt?: Date;

  viewsCount: number;
  inquiriesCount: number;
  visitsCount: number;
  applicationsCount: number;
  statusHistory: Array<{
    status: string;
    note?: string;
    changedBy?: Types.ObjectId;
    changedAt: Date;
  }>;

  createdAt: Date;
  updatedAt: Date;
}

const MarketplaceListingSchema = new Schema<IMarketplaceListing>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    propertyId: { type: Schema.Types.ObjectId, ref: "Property", required: true, index: true },
    unitId: { type: Schema.Types.ObjectId, ref: "RentalUnit", index: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    category: { type: String, enum: LISTING_CATEGORIES, default: "FLAT", index: true },
    description: { type: String, required: true, maxlength: 3000 },
    highlights: { type: [String], default: [] },

    monthlyRent: { type: Number, required: true, min: 0, index: true },
    securityDeposit: { type: Number, default: 0, min: 0 },
    negotiable: { type: Boolean, default: false },
    minRentalMonths: { type: Number, default: 1, min: 1, max: 120 },
    includedCharges: { type: String, default: "", maxlength: 400 },
    additionalCharges: { type: String, default: "", maxlength: 400 },

    province: { type: String, default: "Bagmati", trim: true },
    district: { type: String, default: "Kathmandu", trim: true, index: true },
    municipality: { type: String, default: "", trim: true },
    wardNumber: { type: String, default: "", trim: true },
    localArea: { type: String, default: "", trim: true },
    publicAddress: { type: String, required: true, trim: true, maxlength: 240 },
    mapUrl: { type: String, trim: true, maxlength: 400 },

    bedrooms: { type: Number, default: 1, min: 0, max: 50 },
    bathrooms: { type: Number, default: 1, min: 0, max: 50 },
    kitchens: { type: Number, default: 0, min: 0, max: 20 },
    areaSqFt: { type: Number, min: 0 },
    floorNumber: { type: Number, default: 1, min: -2, max: 100 },
    furnishing: {
      type: String,
      enum: ["UNFURNISHED", "SEMI_FURNISHED", "FULLY_FURNISHED"],
      default: "UNFURNISHED",
      index: true,
    },
    maxOccupants: { type: Number, min: 1, max: 100 },
    parkingAvailable: { type: Boolean, default: false },

    facilities: { type: [String], default: [] },
    imageKeys: { type: [String], default: [] },
    coverImageKey: { type: String },
    videoUrl: { type: String, trim: true, maxlength: 400 },

    availableFrom: { type: Date, default: Date.now },
    houseRules: { type: String, default: "", maxlength: 1000 },
    utilityNotes: { type: String, default: "", maxlength: 600 },
    visitSchedule: { type: String, default: "By appointment", maxlength: 300 },

    contactName: { type: String, required: true, trim: true, maxlength: 120 },
    contactPhone: { type: String, required: true, trim: true, maxlength: 30 },
    contactEmail: { type: String, trim: true, lowercase: true },
    preferredContact: {
      type: String,
      enum: ["PHONE", "EMAIL", "WHATSAPP", "INQUIRY"],
      default: "PHONE",
    },

    listingStatus: {
      type: String,
      enum: LISTING_STATUSES,
      default: "DRAFT",
      index: true,
    },
    verificationStatus: {
      type: String,
      enum: ["UNVERIFIED", "VERIFIED"],
      default: "UNVERIFIED",
      index: true,
    },
    isFeatured: { type: Boolean, default: false, index: true },
    featuredRequested: { type: Boolean, default: false },
    featuredUntil: { type: Date },

    rejectionReason: { type: String, maxlength: 600 },
    adminNotes: { type: String, maxlength: 1000 },
    approvedBy: { type: Schema.Types.ObjectId, ref: "User" },
    approvedAt: { type: Date },
    publishedAt: { type: Date, index: true },
    expiresAt: { type: Date },

    viewsCount: { type: Number, default: 0 },
    inquiriesCount: { type: Number, default: 0 },
    visitsCount: { type: Number, default: 0 },
    applicationsCount: { type: Number, default: 0 },
    statusHistory: {
      type: [
        {
          status: { type: String, required: true },
          note: { type: String },
          changedBy: { type: Schema.Types.ObjectId, ref: "User" },
          changedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  { timestamps: true, collection: "marketplace_listings" }
);

MarketplaceListingSchema.index({ listingStatus: 1, district: 1, monthlyRent: 1 });
MarketplaceListingSchema.index({ listingStatus: 1, isFeatured: -1, publishedAt: -1 });
MarketplaceListingSchema.index(
  { unitId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      unitId: { $exists: true, $type: "objectId" },
      listingStatus: {
        $in: ["DRAFT", "PENDING_APPROVAL", "CORRECTION_REQUIRED", "APPROVED", "PUBLISHED"],
      },
    },
  }
);

export const MarketplaceListing: Model<IMarketplaceListing> =
  mongoose.models.MarketplaceListing ||
  mongoose.model<IMarketplaceListing>("MarketplaceListing", MarketplaceListingSchema);
