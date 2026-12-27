import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IExpense extends Document {
  organizationId: Types.ObjectId;
  propertyId?: Types.ObjectId;
  expenseNumber: string;
  category:
    | "ELECTRICITY"
    | "WATER"
    | "INTERNET"
    | "REPAIRS"
    | "MAINTENANCE"
    | "CLEANING"
    | "STAFF_SALARY"
    | "SECURITY"
    | "PROPERTY_TAX"
    | "INSURANCE"
    | "OFFICE"
    | "OTHER";
  amount: number;
  expenseDate: Date;
  vendor?: string;
  paymentMethod: "CASH" | "BANK_TRANSFER" | "FONEPAY" | "ESEWA" | "KHALTI" | "CHEQUE";
  description: string;
  status: "APPROVED" | "PENDING" | "REJECTED";
  recordedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ExpenseSchema = new Schema<IExpense>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
    propertyId: { type: Schema.Types.ObjectId, ref: "Property", index: true },
    expenseNumber: { type: String, required: true, unique: true },
    category: {
      type: String,
      enum: [
        "ELECTRICITY",
        "WATER",
        "INTERNET",
        "REPAIRS",
        "MAINTENANCE",
        "CLEANING",
        "STAFF_SALARY",
        "SECURITY",
        "PROPERTY_TAX",
        "INSURANCE",
        "OFFICE",
        "OTHER",
      ],
      default: "OTHER",
      index: true,
    },
    amount: { type: Number, required: true, min: 0.01 },
    expenseDate: { type: Date, default: Date.now, index: true },
    vendor: { type: String, trim: true },
    paymentMethod: {
      type: String,
      enum: ["CASH", "BANK_TRANSFER", "FONEPAY", "ESEWA", "KHALTI", "CHEQUE"],
      default: "CASH",
    },
    description: { type: String, required: true, trim: true, maxlength: 500 },
    status: { type: String, enum: ["APPROVED", "PENDING", "REJECTED"], default: "APPROVED" },
    recordedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true, collection: "expenses" }
);

ExpenseSchema.index({ organizationId: 1, expenseDate: -1 });

export const Expense: Model<IExpense> =
  mongoose.models.Expense || mongoose.model<IExpense>("Expense", ExpenseSchema);
