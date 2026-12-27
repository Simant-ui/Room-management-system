import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IPropertyPaymentConfig extends Document {
  organizationId: Types.ObjectId;
  propertyId: Types.ObjectId;
  gatewayConfigId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PropertyPaymentConfigSchema = new Schema<IPropertyPaymentConfig>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
    propertyId: { type: Schema.Types.ObjectId, ref: "Property", required: true },
    gatewayConfigId: { type: Schema.Types.ObjectId, ref: "PaymentGatewayConfig", required: true },
  },
  { timestamps: true, collection: "property_payment_configs" }
);

PropertyPaymentConfigSchema.index({ organizationId: 1, propertyId: 1 }, { unique: true });

export const PropertyPaymentConfig: Model<IPropertyPaymentConfig> =
  mongoose.models.PropertyPaymentConfig ||
  mongoose.model<IPropertyPaymentConfig>("PropertyPaymentConfig", PropertyPaymentConfigSchema);
