"use client";

import { useEffect, useState } from "react";
import { TenantShell } from "@/components/TenantShell";
import { Download, Eye } from "lucide-react";

interface PaymentRow {
  _id: string;
  receiptNumber: string;
  amount: number;
  method: string;
  paidAt: string;
  reference?: string;
  invoiceId?: { invoiceNumber?: string; billingMonth?: string };
}

const fmt = (n: number) => `NPR ${Number(n || 0).toLocaleString("en-NP", { maximumFractionDigits: 0 })}`;

export default function TenantPaymentsPage() {
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/tenant/rentals")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setPayments(d.payments || []);
          setEmail(d.user?.email || "");
        }
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <TenantShell
      title="Payment History & Receipts"
      subtitle="All verified rent payments recorded for your rentals. Download official PDF receipts anytime."
      userEmail={email}
    >
      <div className="rounded-2xl bg-white border border-[#E2E8F0] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#F8FAFC] text-[#475569] text-xs uppercase border-b border-[#E2E8F0]">
            <tr>
              <th className="text-left p-3.5">Receipt #</th>
              <th className="text-left p-3.5">Invoice</th>
              <th className="text-left p-3.5">Method</th>
              <th className="text-left p-3.5">Date</th>
              <th className="text-right p-3.5">Amount</th>
              <th className="text-right p-3.5">Receipt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {loading ? (
              <tr><td colSpan={6} className="p-8 text-center text-[#64748B]">Loading payments...</td></tr>
            ) : payments.length === 0 ? (
              <tr><td colSpan={6} className="p-8 text-center text-[#64748B]">No verified payments recorded yet.</td></tr>
            ) : (
              payments.map((p) => (
                <tr key={p._id}>
                  <td className="p-3.5 font-mono text-xs font-semibold">{p.receiptNumber}</td>
                  <td className="p-3.5 text-xs">{p.invoiceId?.invoiceNumber || "—"} {p.invoiceId?.billingMonth ? `(${p.invoiceId.billingMonth})` : ""}</td>
                  <td className="p-3.5 text-xs">{p.method}</td>
                  <td className="p-3.5 text-xs text-[#64748B]">{new Date(p.paidAt).toLocaleDateString("en-GB")}</td>
                  <td className="p-3.5 text-right font-bold text-[#0F766E] tabular-nums">{fmt(p.amount)}</td>
                  <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                    <a
                      href={`/api/payments/${p._id}/receipt?inline=1`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center p-1.5 rounded-lg border border-[#E2E8F0] text-[#475569] hover:text-[#0F766E]"
                      title="Preview Receipt"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={`/api/payments/${p._id}/receipt`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F0F9F7] border border-[#CCFBF1] text-[#0F766E] text-xs font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" /> PDF
                    </a>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </TenantShell>
  );
}
