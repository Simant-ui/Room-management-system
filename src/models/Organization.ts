import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICustomLimits {
  maxProperties?: number; // -1 = unlimited
  maxUnits?: number;
  maxStaff?: number;
}

export interface IOrganization extends Document {
  name: string;
  slug: string;
  plan: "FREE" | "STARTER" | "PRO" | "ENTERPRISE";
  organizationStatus: "ACTIVE" | "READ_ONLY" | "SUSPENDED";
  subscriptionStatus:
    | "ACTIVE"
    | "TRIAL"
    | "PAUSED"
    | "GRACE_PERIOD"
    | "PAST_DUE"
    | "EXPIRED"
    | "CANCELLED"
    | "LIFETIME"
    | "COMPLIMENTARY"
    | "SUSPENDED";
  subscriptionEndsAt?: Date;
  trialStartedAt?: Date;
  trialPausedAt?: Date;
  trialRemainingDaysOnPause?: number;
  isLifetime: boolean;
  isComplimentary: boolean;
  statusReason?: string;
  customLimits?: ICustomLimits;
  featureOverrides?: Record<string, boolean>;
  billingTimezone: string;
  currency: string;
  storageUsedBytes: number;
  storageQuotaBytes: number;
  createdAt: Date;
  updatedAt: Date;
}

const OrganizationSchema = new Schema<IOrganization>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    plan: { type: String, enum: ["FREE", "STARTER", "PRO", "ENTERPRISE"], default: "FREE" },
    organizationStatus: {
      type: String,
      enum: ["ACTIVE", "READ_ONLY", "SUSPENDED"],
      default: "ACTIVE",
      index: true,
    },
    subscriptionStatus: {
      type: String,
      enum: [
        "ACTIVE",
        "TRIAL",
        "PAUSED",
        "GRACE_PERIOD",
        "PAST_DUE",
        "EXPIRED",
        "CANCELLED",
        "LIFETIME",
        "COMPLIMENTARY",
        "SUSPENDED",
      ],
      default: "TRIAL",
      index: true,
    },
    subscriptionEndsAt: { type: Date },
    trialStartedAt: { type: Date },
    trialPausedAt: { type: Date },
    trialRemainingDaysOnPause: { type: Number },
    isLifetime: { type: Boolean, default: false },
    isComplimentary: { type: Boolean, default: false },
    statusReason: { type: String, maxlength: 500 },
    customLimits: {
      maxProperties: { type: Number },
      maxUnits: { type: Number },
      maxStaff: { type: Number },
    },
    featureOverrides: { type: Schema.Types.Mixed, default: {} },
    billingTimezone: { type: String, default: "Asia/Kathmandu" },
    currency: { type: String, default: "NPR" },
    storageUsedBytes: { type: Number, default: 0 },
    storageQuotaBytes: { type: Number, default: 5 * 1024 * 1024 * 1024 },
  },
  { timestamps: true }
);

export const Organization: Model<IOrganization> =
  mongoose.models.Organization || mongoose.model<IOrganization>("Organization", OrganizationSchema);
