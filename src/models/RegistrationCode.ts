import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IRegistrationCode extends Document {
  code: string;
  maxUses: number;
  usedCount: number;
  assignedPlan: "FREE" | "STARTER" | "PRO" | "ENTERPRISE";
  trialDays: number;
  expiresAt?: Date;
  isActive: boolean;
  notes?: string;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const RegistrationCodeSchema = new Schema<IRegistrationCode>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    maxUses: { type: Number, default: 1, min: 1 },
    usedCount: { type: Number, default: 0, min: 0 },
    assignedPlan: { type: String, enum: ["FREE", "STARTER", "PRO", "ENTERPRISE"], default: "FREE" },
    trialDays: { type: Number, default: 30, min: 0 },
    expiresAt: { type: Date },
    isActive: { type: Boolean, default: true },
    notes: { type: String, maxlength: 300 },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true, collection: "registration_codes" }
);

export const RegistrationCode: Model<IRegistrationCode> =
  mongoose.models.RegistrationCode ||
  mongoose.model<IRegistrationCode>("RegistrationCode", RegistrationCodeSchema);
