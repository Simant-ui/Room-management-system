import crypto from "crypto";
import mongoose, { Types } from "mongoose";
import { LedgerEntry } from "../models/LedgerEntry";

interface JournalLine {
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
}

/**
 * Posts a balanced double-entry journal inside an optional MongoDB transaction session.
 * Throws immediately if total debits !== total credits.
 */
export async function postBalancedJournal(params: {
  organizationId: Types.ObjectId | string;
  description: string;
  referenceType: "INVOICE" | "PAYMENT" | "EXPENSE" | "DEPOSIT" | "ADJUSTMENT";
  referenceId: Types.ObjectId | string;
  lines: JournalLine[];
  session?: mongoose.ClientSession;
}): Promise<string> {
  const totalDebit = Number(params.lines.reduce((s, l) => s + l.debit, 0).toFixed(2));
  const totalCredit = Number(params.lines.reduce((s, l) => s + l.credit, 0).toFixed(2));

  if (Math.abs(totalDebit - totalCredit) > 0.001) {
    throw new Error(`Unbalanced journal entry: debit=${totalDebit} credit=${totalCredit}`);
  }

  const journalId = `JRN-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const docs = params.lines.map((line) => ({
    organizationId: params.organizationId,
    journalId,
    accountCode: line.accountCode,
    accountName: line.accountName,
    debit: line.debit,
    credit: line.credit,
    description: params.description,
    referenceType: params.referenceType,
    referenceId: params.referenceId,
    entryDate: new Date(),
  }));

  await LedgerEntry.insertMany(docs, { session: params.session });
  return journalId;
}

export async function recordInvoiceJournal(params: {
  organizationId: Types.ObjectId | string;
  invoiceId: Types.ObjectId | string;
  invoiceNumber: string;
  totalAmount: number;
  session?: mongoose.ClientSession;
}) {
  return postBalancedJournal({
    organizationId: params.organizationId,
    description: `Rent Invoice #${params.invoiceNumber}`,
    referenceType: "INVOICE",
    referenceId: params.invoiceId,
    session: params.session,
    lines: [
      { accountCode: "1200", accountName: "Accounts Receivable", debit: params.totalAmount, credit: 0 },
      { accountCode: "4000", accountName: "Rental & Utility Income", debit: 0, credit: params.totalAmount },
    ],
  });
}

export async function recordPaymentJournal(params: {
  organizationId: Types.ObjectId | string;
  paymentId: Types.ObjectId | string;
  receiptNumber: string;
  amount: number;
  method: string;
  session?: mongoose.ClientSession;
}) {
  const cashCode = params.method === "CASH" ? "1010" : "1020";
  const cashName = params.method === "CASH" ? "Cash on Hand" : "Bank / Digital Wallet";
  return postBalancedJournal({
    organizationId: params.organizationId,
    description: `Payment Receipt #${params.receiptNumber} (${params.method})`,
    referenceType: "PAYMENT",
    referenceId: params.paymentId,
    session: params.session,
    lines: [
      { accountCode: cashCode, accountName: cashName, debit: params.amount, credit: 0 },
      { accountCode: "1200", accountName: "Accounts Receivable", debit: 0, credit: params.amount },
    ],
  });
}
