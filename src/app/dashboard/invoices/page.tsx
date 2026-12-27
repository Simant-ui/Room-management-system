"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, Plus, QrCode, Wallet, Search } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";

interface InvoiceItem {
  _id: string;
  invoiceNumber: string;
  billingMonth: string;
  invoiceDate?: string;
  dueDate?: string;
  totalAmount: number;
  paidAmount: number;
  status: string;
  tenantId?: { fullName: string; unitNumber: string; phone?: string };
  propertyId?: { name: string };
}

interface Summary {
  totalInvoices: number;
  totalInvoiced: number;
  totalCollected: number;
  outstandingAmount: number;
  overdueAmount: number;
  counts: Record<string, number>;
}

const TABS = ["ALL", "DRAFT", "UNPAID", "PARTIAL", "PAID", "OVERDUE"];

export default function InvoicesPage() {
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [tab, setTab] = useState("ALL");
  const [search, setSearch] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [payingInvoice, setPayingInvoice] = useState<InvoiceItem | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("CASH");
  const [payRef, setPayRef] = useState("");

  async function load() {
    const params = new URLSearchParams({ limit: "50" });
    if (tab !== "ALL") params.set("status", tab);
    if (search.trim()) params.set("q", search.trim());
    const res = await fetch(`/api/invoices?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setItems(data.items || []);
      setSummary(data.summary || null);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  async function submitPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payingInvoice) return;
    setMsg("");
    setErr("");
    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        invoiceId: payingInvoice._id,
        amount: Number(payAmount),
        method: payMethod,
        reference: payRef || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Failed to record payment");
      return;
    }
    setMsg(`Payment recorded (${data.payment?.receiptNumber}). Ledger & invoice updated.`);
    setPayingInvoice(null);
    setPayAmount("");
    setPayRef("");
    await load();
  }

  const badgeClass = (s: string) => {
    if (s === "PAID") return "bg-green-100 text-green-800";
    if (s === "PARTIAL") return "bg-amber-100 text-amber-800";
    if (s === "OVERDUE") return "bg-red-100 text-red-700";
    if (s === "DRAFT") return "bg-slate-100 text-slate-700";
    return "bg-muted text-foreground";
  };

  return (
    <DashboardShell
      title="Rent Invoices"
      subtitle="Enterprise billing dashboard with itemized invoices, PDFs, Fonepay QR, and instant payment posting."
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <p className="text-xs text-muted-foreground uppercase">Total Invoiced</p>
          <p className="text-2xl font-bold tabular-nums mt-1">NPR {(summary?.totalInvoiced ?? 0).toLocaleString()}</p>
          <p className="text-[11px] text-muted-foreground">{summary?.totalInvoices ?? 0} invoices</p>
        </div>
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <p className="text-xs text-muted-foreground uppercase">Collected</p>
          <p className="text-2xl font-bold text-[#16A34A] tabular-nums mt-1">NPR {(summary?.totalCollected ?? 0).toLocaleString()}</p>
          <p className="text-[11px] text-muted-foreground">{summary?.counts?.PAID ?? 0} paid</p>
        </div>
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <p className="text-xs text-muted-foreground uppercase">Outstanding</p>
          <p className="text-2xl font-bold text-[#F59E0B] tabular-nums mt-1">NPR {(summary?.outstandingAmount ?? 0).toLocaleString()}</p>
          <p className="text-[11px] text-muted-foreground">{(summary?.counts?.UNPAID ?? 0) + (summary?.counts?.PARTIAL ?? 0)} open</p>
        </div>
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <p className="text-xs text-muted-foreground uppercase">Overdue</p>
          <p className="text-2xl font-bold text-[#DC2626] tabular-nums mt-1">NPR {(summary?.overdueAmount ?? 0).toLocaleString()}</p>
          <p className="text-[11px] text-muted-foreground">{summary?.counts?.OVERDUE ?? 0} overdue</p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                tab === t ? "bg-primary text-primary-foreground" : "border bg-card hover:bg-muted"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border bg-card px-2.5 py-1.5">
            <Search className="w-3.5 h-3.5 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void load()}
              placeholder="Invoice # or month..."
              className="bg-transparent outline-none text-xs w-40"
            />
          </div>
          <Link
            href="/dashboard/invoices/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90"
          >
            <Plus className="w-4 h-4" /> Create Invoice
          </Link>
        </div>
      </div>

      {msg && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{msg}</div>}
      {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      {/* Receive Payment Modal */}
      {payingInvoice && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={submitPayment} className="w-full max-w-md rounded-xl border bg-card p-6 space-y-4 shadow-xl">
            <h2 className="font-bold text-lg">Receive Payment — {payingInvoice.invoiceNumber}</h2>
            <p className="text-xs text-muted-foreground">
              {payingInvoice.tenantId?.fullName} • Remaining: NPR {Math.max(0, payingInvoice.totalAmount - payingInvoice.paidAmount).toLocaleString()}
            </p>
            <div>
              <label className="block text-xs font-semibold mb-1">Amount Received (NPR)</label>
              <input type="number" step="0.01" required value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm bg-background" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Payment Method</label>
              <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm bg-background">
                <option value="CASH">Cash</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="FONEPAY">Fonepay</option>
                <option value="ESEWA">eSewa</option>
                <option value="KHALTI">Khalti</option>
                <option value="CHEQUE">Cheque</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Reference / Trace ID (optional)</label>
              <input value={payRef} onChange={(e) => setPayRef(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm bg-background" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPayingInvoice(null)} className="px-4 py-2 rounded-lg border text-sm">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">Record Payment</button>
            </div>
          </form>
        </div>
      )}

      {/* Table */}
      <div className="rounded-xl border bg-card overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">Invoice #</th>
              <th className="p-3">Tenant / Property</th>
              <th className="p-3">Month</th>
              <th className="p-3 text-right">Amount</th>
              <th className="p-3 text-right">Paid</th>
              <th className="p-3 text-right">Due</th>
              <th className="p-3">Status</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-10 text-center text-muted-foreground">
                  No invoices match this filter. Click <strong>Create Invoice</strong> to generate one.
                </td>
              </tr>
            ) : (
              items.map((inv) => {
                const due = Math.max(0, inv.totalAmount - inv.paidAmount);
                return (
                  <tr key={inv._id} className="border-b last:border-0">
                    <td className="p-3 font-mono text-xs">{inv.invoiceNumber}</td>
                    <td className="p-3">
                      <p className="font-medium">{inv.tenantId?.fullName || "-"}</p>
                      <p className="text-xs text-muted-foreground">{inv.propertyId?.name} • Unit {inv.tenantId?.unitNumber}</p>
                    </td>
                    <td className="p-3 text-xs">{inv.billingMonth}</td>
                    <td className="p-3 text-right tabular-nums font-semibold">NPR {inv.totalAmount.toLocaleString()}</td>
                    <td className="p-3 text-right tabular-nums text-[#16A34A]">NPR {inv.paidAmount.toLocaleString()}</td>
                    <td className="p-3 text-right tabular-nums text-[#DC2626] font-medium">NPR {due.toLocaleString()}</td>
                    <td className="p-3"><span className={`px-2 py-0.5 rounded text-xs font-medium ${badgeClass(inv.status)}`}>{inv.status}</span></td>
                    <td className="p-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {inv.status !== "PAID" && inv.status !== "DRAFT" && (
                          <button
                            onClick={() => {
                              setPayingInvoice(inv);
                              setPayAmount(String(due));
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#16A34A] text-white text-xs font-medium"
                          >
                            <Wallet className="w-3.5 h-3.5" /> Pay
                          </button>
                        )}
                        <a href={`/api/invoices/${inv._id}/pdf`} className="inline-flex items-center gap-1 px-2.5 py-1 rounded border text-xs hover:bg-muted">
                          <Download className="w-3.5 h-3.5" /> PDF
                        </a>
                        <Link href={`/pay/${inv._id}`} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-primary text-primary-foreground text-xs">
                          <QrCode className="w-3.5 h-3.5" /> QR
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
