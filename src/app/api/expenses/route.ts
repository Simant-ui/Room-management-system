import mongoose from "mongoose";
import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Expense } from "@/models/Expense";
import { postBalancedJournal } from "@/services/accounting";

const expenseSchema = z.object({
  propertyId: z.string().optional(),
  category: z.enum([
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
  ]),
  amount: z.coerce.number().positive(),
  expenseDate: z.string().optional(),
  vendor: z.string().max(120).optional(),
  paymentMethod: z.enum(["CASH", "BANK_TRANSFER", "FONEPAY", "ESEWA", "KHALTI", "CHEQUE"]).default("CASH"),
  description: z.string().min(2).max(500),
});

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId || session.role === "TENANT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || 25)));
  const skip = (page - 1) * limit;

  await connectDB();
  const [items, total] = await Promise.all([
    Expense.find({ organizationId: session.organizationId })
      .populate("propertyId", "name")
      .sort({ expenseDate: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Expense.countDocuments({ organizationId: session.organizationId }),
  ]);

  return NextResponse.json({ items, total, page, limit });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId || !["OWNER", "MANAGER"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = expenseSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid expense data", details: parsed.error.flatten() }, { status: 400 });
  }

  await connectDB();
  const dbSession = await mongoose.startSession();
  try {
    let created;
    await dbSession.withTransaction(async () => {
      const expenseNumber = `EXP-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
      const [exp] = await Expense.create(
        [
          {
            organizationId: session.organizationId,
            propertyId: parsed.data.propertyId || undefined,
            expenseNumber,
            category: parsed.data.category,
            amount: parsed.data.amount,
            expenseDate: parsed.data.expenseDate ? new Date(parsed.data.expenseDate) : new Date(),
            vendor: parsed.data.vendor,
            paymentMethod: parsed.data.paymentMethod,
            description: parsed.data.description,
            recordedBy: session.userId,
          },
        ],
        { session: dbSession }
      );
      created = exp;

      const creditCode = parsed.data.paymentMethod === "CASH" ? "1010" : "1020";
      const creditName = parsed.data.paymentMethod === "CASH" ? "Cash on Hand" : "Bank / Digital Wallet";
      await postBalancedJournal({
        organizationId: session.organizationId!,
        description: `Expense #${expenseNumber} — ${parsed.data.category}: ${parsed.data.description}`,
        referenceType: "EXPENSE",
        referenceId: String(exp._id),
        session: dbSession,
        lines: [
          { accountCode: "5000", accountName: `Expense: ${parsed.data.category}`, debit: parsed.data.amount, credit: 0 },
          { accountCode: creditCode, accountName: creditName, debit: 0, credit: parsed.data.amount },
        ],
      });
    });

    return NextResponse.json({ expense: created }, { status: 201 });
  } catch (err) {
    console.error("[Expenses POST]", err);
    return NextResponse.json({ error: "Failed to record expense" }, { status: 500 });
  } finally {
    await dbSession.endSession();
  }
}
