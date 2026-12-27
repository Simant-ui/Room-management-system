import mongoose, { Schema, Document, Model } from "mongoose";

export interface ISubscriptionPlan extends Document {
  code: string;
  name: string;
  monthlyPriceNpr: number;
  annualPriceNpr: number;
  maxUnits: number; // -1 = unlimited
  maxProperties: number; // -1 = unlimited
  maxStaff: number; // -1 = unlimited
  features: string[];
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const SubscriptionPlanSchema = new Schema<ISubscriptionPlan>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    monthlyPriceNpr: { type: Number, required: true, min: 0 },
    annualPriceNpr: { type: Number, required: true, min: 0 },
    maxUnits: { type: Number, required: true, default: 3 },
    maxProperties: { type: Number, required: true, default: 1 },
    maxStaff: { type: Number, required: true, default: 1 },
    features: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true, collection: "subscription_plans" }
);

export const SubscriptionPlan: Model<ISubscriptionPlan> =
  mongoose.models.SubscriptionPlan ||
  mongoose.model<ISubscriptionPlan>("SubscriptionPlan", SubscriptionPlanSchema);
