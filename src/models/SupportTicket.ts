import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface ISupportTicket extends Document {
  ticketNumber: string;
  organizationId?: Types.ObjectId;
  createdBy: Types.ObjectId;
  creatorEmail: string;
  category:
    | "ACCOUNT"
    | "LOGIN"
    | "BILLING"
    | "PAYMENT"
    | "FONEPAY"
    | "UTILITY"
    | "PROPERTY"
    | "TENANT"
    | "SUBSCRIPTION"
    | "TECHNICAL"
    | "GENERAL";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  subject: string;
  description: string;
  status: "OPEN" | "ASSIGNED" | "IN_PROGRESS" | "WAITING_CUSTOMER" | "RESOLVED" | "CLOSED";
  adminResponse?: string;
  createdAt: Date;
  updatedAt: Date;
}

const SupportTicketSchema = new Schema<ISupportTicket>(
  {
    ticketNumber: { type: String, required: true, unique: true },
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    creatorEmail: { type: String, required: true },
    category: {
      type: String,
      enum: [
        "ACCOUNT",
        "LOGIN",
        "BILLING",
        "PAYMENT",
        "FONEPAY",
        "UTILITY",
        "PROPERTY",
        "TENANT",
        "SUBSCRIPTION",
        "TECHNICAL",
        "GENERAL",
      ],
      default: "GENERAL",
    },
    priority: { type: String, enum: ["LOW", "MEDIUM", "HIGH", "URGENT"], default: "MEDIUM" },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, maxlength: 3000 },
    status: {
      type: String,
      enum: ["OPEN", "ASSIGNED", "IN_PROGRESS", "WAITING_CUSTOMER", "RESOLVED", "CLOSED"],
      default: "OPEN",
      index: true,
    },
    adminResponse: { type: String, maxlength: 2000 },
  },
  { timestamps: true, collection: "support_tickets" }
);

export const SupportTicket: Model<ISupportTicket> =
  mongoose.models.SupportTicket ||
  mongoose.model<ISupportTicket>("SupportTicket", SupportTicketSchema);
