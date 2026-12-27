import mongoose, { Schema, Document, Model } from "mongoose";

export interface IOtpChallenge extends Document {
  email: string;
  purpose: "OWNER_REGISTRATION" | "PASSWORD_RESET";
  otpHash: string;
  expiresAt: Date;
  attempts: number;
  maxAttempts: number;
  verifiedAt?: Date;
  usedAt?: Date;
  createdAt: Date;
}

const OtpChallengeSchema = new Schema<IOtpChallenge>(
  {
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    purpose: { type: String, enum: ["OWNER_REGISTRATION", "PASSWORD_RESET"], default: "OWNER_REGISTRATION" },
    otpHash: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: true },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 5 },
    verifiedAt: { type: Date },
    usedAt: { type: Date },
  },
  { timestamps: true, collection: "otp_challenges" }
);

export const OtpChallenge: Model<IOtpChallenge> =
  mongoose.models.OtpChallenge || mongoose.model<IOtpChallenge>("OtpChallenge", OtpChallengeSchema);
