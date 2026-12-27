import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { LedgerEntry } from "@/models/LedgerEntry";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || !session.organizationId || session.role === "TENANT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await connectDB();
  const orgId = new mongoose.Types.ObjectId(session.organizationId);

  const [trialBalance, recentEntries] = await Promise.all([
    LedgerEntry.aggregate([
      { $match: { organizationId: orgId } },
      {
        $group: {
          _id: { code: "$accountCode", name: "$accountName" },
          totalDebit: { $sum: "$debit" },
          totalCredit: { $sum: "$credit" },
        },
      },
      { $sort: { "_id.code": 1 } },
    ]),
    LedgerEntry.find({ organizationId: orgId }).sort({ entryDate: -1 }).limit(50).lean(),
  ]);

  const sumDebit = trialBalance.reduce((s, r) => s + r.totalDebit, 0);
  const sumCredit = trialBalance.reduce((s, r) => s + r.totalCredit, 0);

  return NextResponse.json(
    {
      trialBalance: trialBalance.map((r) => ({
        accountCode: r._id.code,
        accountName: r._id.name,
        debit: Number(r.totalDebit.toFixed(2)),
        credit: Number(r.totalCredit.toFixed(2)),
        balance: Number((r.totalDebit - r.totalCredit).toFixed(2)),
      })),
      totals: {
        debit: Number(sumDebit.toFixed(2)),
        credit: Number(sumCredit.toFixed(2)),
        balanced: Math.abs(sumDebit - sumCredit) < 0.01,
      },
      recentEntries,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
