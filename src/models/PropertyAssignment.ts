import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IPropertyAssignment extends Document {
  organizationId: Types.ObjectId;
  propertyId: Types.ObjectId;
  userId: Types.ObjectId;
  role: "CO_OWNER" | "MANAGER" | "ACCOUNTANT" | "COLLECTION_OFFICER" | "MAINTENANCE_STAFF" | "RECEPTIONIST";
  permissions: string[];
  status: "ACTIVE" | "SUSPENDED";
  assignedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PropertyAssignmentSchema = new Schema<IPropertyAssignment>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
    propertyId: { type: Schema.Types.ObjectId, ref: "Property", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    role: {
      type: String,
      enum: ["CO_OWNER", "MANAGER", "ACCOUNTANT", "COLLECTION_OFFICER", "MAINTENANCE_STAFF", "RECEPTIONIST"],
      required: true,
    },
    permissions: { type: [String], default: ["VIEW"] },
    status: { type: String, enum: ["ACTIVE", "SUSPENDED"], default: "ACTIVE" },
    assignedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true, collection: "property_assignments" }
);

PropertyAssignmentSchema.index({ organizationId: 1, propertyId: 1, userId: 1 }, { unique: true });

export const PropertyAssignment: Model<IPropertyAssignment> =
  mongoose.models.PropertyAssignment ||
  mongoose.model<IPropertyAssignment>("PropertyAssignment", PropertyAssignmentSchema);
