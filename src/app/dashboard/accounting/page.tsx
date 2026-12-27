"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";

interface AccountingSummary {
  trialBalance: Array<{
    accountCode: string;
    accountName: string;
    debit: number;
    credit: number;
    balance: number;
  }>;
  totals: { debit: number; credit: number; balanced: boolean };
  recentEntries: Array<{
    _id: string;
    journalId: string;
    accountCode: string;
    accountName: string;
    debit: number;
    credit: number;
    description: string;
    entryDate: string;
  }>;
}

export default function AccountingPage() {
  const [data, setData] = useState<AccountingSummary | null>(null);

  useEffect(() => {
    fetch("/api/accounting/summary")
      .then((r) => (r.ok ? r.json() : null))
      .then(setData)
      .catch(() => {});
  }, []);

  return (
    <DashboardShell title="Double-Entry Accounting" subtitle="Live Trial Balance and General Ledger generated from MongoDB transactions.">
      {data && (
        <div className="flex items-center gap-2 rounded-xl border bg-card p-4 text-sm font-medium">
          {data.totals.balanced ? (
            <>
              <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
              <span>Books are balanced — Total Debit: NPR {data.totals.debit.toLocaleString()} = Total Credit: NPR {data.totals.credit.toLocaleString()}</span>
            </>
          ) : (
            <>
              <AlertTriangle className="w-5 h-5 text-[#DC2626]" />
              <span>Out of balance — Debit: NPR {data.totals.debit} vs Credit: NPR {data.totals.credit}</span>
            </>
          )}
        </div>
      )}

      <div className="rounded-xl border bg-card overflow-x-auto shadow-sm">
        <div className="p-4 border-b font-semibold text-base">Trial Balance</div>
        <table className="w-full text-sm text-left">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">Code</th>
              <th className="p-3">Account</th>
              <th className="p-3 text-right">Debit (NPR)</th>
              <th className="p-3 text-right">Credit (NPR)</th>
              <th className="p-3 text-right">Net Balance</th>
            </tr>
          </thead>
          <tbody>
            {!data || data.trialBalance.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No journal entries posted yet.</td></tr>
            ) : (
              data.trialBalance.map((row) => (
                <tr key={row.accountCode} className="border-b last:border-0">
                  <td className="p-3 font-mono text-xs">{row.accountCode}</td>
                  <td className="p-3 font-medium">{row.accountName}</td>
                  <td className="p-3 text-right tabular-nums">{row.debit.toLocaleString()}</td>
                  <td className="p-3 text-right tabular-nums">{row.credit.toLocaleString()}</td>
                  <td className="p-3 text-right tabular-nums font-semibold">{row.balance.toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl border bg-card overflow-x-auto shadow-sm">
        <div className="p-4 border-b font-semibold text-base">Recent General Ledger Entries</div>
        <table className="w-full text-sm text-left">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">Journal ID</th>
              <th className="p-3">Account</th>
              <th className="p-3">Description</th>
              <th className="p-3 text-right">Debit</th>
              <th className="p-3 text-right">Credit</th>
            </tr>
          </thead>
          <tbody>
            {!data || data.recentEntries.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No ledger entries yet.</td></tr>
            ) : (
              data.recentEntries.map((e) => (
                <tr key={e._id} className="border-b last:border-0">
                  <td className="p-3 font-mono text-xs">{e.journalId}</td>
                  <td className="p-3 text-xs">{e.accountCode} — {e.accountName}</td>
                  <td className="p-3 text-xs">{e.description}</td>
                  <td className="p-3 text-right tabular-nums">{e.debit > 0 ? e.debit.toLocaleString() : "-"}</td>
                  <td className="p-3 text-right tabular-nums">{e.credit > 0 ? e.credit.toLocaleString() : "-"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
