import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  phone?: string;
  role: "SUPER_ADMIN" | "OWNER" | "MANAGER" | "TENANT";
  organizationId?: Types.ObjectId;
  isActive: boolean;
  lastLoginAt?: Date;
  resetToken?: string;
  resetTokenExpiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, trim: true },
    role: { type: String, enum: ["SUPER_ADMIN", "OWNER", "MANAGER", "TENANT"], default: "OWNER", index: true },
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", index: true },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date },
    resetToken: { type: String, select: false },
    resetTokenExpiresAt: { type: Date, select: false },
  },
  { timestamps: true }
);

export const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
