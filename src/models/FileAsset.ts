import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IFileAsset extends Document {
  organizationId: Types.ObjectId;
  uploadedBy: Types.ObjectId;
  category: string;
  visibility: "PUBLIC" | "PRIVATE";
  originalName: string;
  filename: string;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
  checksumSha256: string;
  createdAt: Date;
}

const FileAssetSchema = new Schema<IFileAsset>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    category: { type: String, required: true, index: true },
    visibility: { type: String, enum: ["PUBLIC", "PRIVATE"], required: true, index: true },
    originalName: { type: String, required: true },
    filename: { type: String, required: true },
    storageKey: { type: String, required: true, unique: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    checksumSha256: { type: String, required: true },
  },
  { timestamps: true }
);

export const FileAsset: Model<IFileAsset> =
  mongoose.models.FileAsset || mongoose.model<IFileAsset>("FileAsset", FileAssetSchema);
