import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IUser extends Document {
  name: string;
  username?: string;
  email: string;
  passwordHash: string;
  phone?: string;
  role: "SUPER_ADMIN" | "OWNER" | "MANAGER" | "TENANT";
  organizationId?: Types.ObjectId;
  isActive: boolean;
  mustChangePassword: boolean;
  passwordChangedAt?: Date;
  temporaryCredentialExpiresAt?: Date;
  emailVerifiedAt?: Date;
  lastLoginAt?: Date;
  resetToken?: string;
  resetTokenExpiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    username: { type: String, unique: true, sparse: true, uppercase: true, trim: true, index: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, trim: true },
    role: { type: String, enum: ["SUPER_ADMIN", "OWNER", "MANAGER", "TENANT"], default: "OWNER", index: true },
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", index: true },
    isActive: { type: Boolean, default: true },
    mustChangePassword: { type: Boolean, default: false },
    passwordChangedAt: { type: Date },
    temporaryCredentialExpiresAt: { type: Date },
    emailVerifiedAt: { type: Date },
    lastLoginAt: { type: Date },
    resetToken: { type: String, select: false },
    resetTokenExpiresAt: { type: Date, select: false },
  },
  { timestamps: true }
);

export const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
