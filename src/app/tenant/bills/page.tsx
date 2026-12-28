"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { TenantShell } from "@/components/TenantShell";
import { Download, Eye, QrCode, Share2, FileSpreadsheet } from "lucide-react";

interface BusinessOpt {
  _id: string;
  businessName: string;
  rentalsCount: number;
}

interface InvoiceRow {
  _id: string;
  invoiceNumber: string;
  billingMonth: string;
  dueDate?: string;
  totalAmount: number;
  paidAmount: number;
  status: string;
  propertyId?: { name?: string };
  organizationId?: { name?: string };
  business?: { _id: string; businessName: string } | null;
}

const fmt = (n: number) => `NPR ${Number(n || 0).toLocaleString("en-NP", { maximumFractionDigits: 0 })}`;
const TABS = ["ALL", "UNPAID", "PARTIAL", "PAID", "OVERDUE"];

export default function TenantBillsPage() {
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [businesses, setBusinesses] = useState<BusinessOpt[]>([]);
  const [businessId, setBusinessId] = useState("all");
  const [summary, setSummary] = useState({ totalInvoiced: 0, totalPaid: 0, totalOutstanding: 0, overdueAmount: 0 });
  const [tab, setTab] = useState("ALL");
  const [q, setQ] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialBiz = params.get("businessId");
    if (initialBiz) setBusinessId(initialBiz);
  }, []);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/tenant/rentals?businessId=${encodeURIComponent(businessId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setInvoices(d.invoices || []);
          setBusinesses(d.businesses || []);
          setSummary(d.summary || {});
          setEmail(d.user?.email || "");
        }
      })
      .finally(() => setLoading(false));
  }, [businessId]);

  const filtered = invoices.filter((inv) => {
    if (tab !== "ALL" && inv.status !== tab) return false;
    if (q.trim()) {
      const s = q.toLowerCase();
      return (
        inv.invoiceNumber.toLowerCase().includes(s) ||
        inv.billingMonth.toLowerCase().includes(s) ||
        (inv.propertyId?.name || "").toLowerCase().includes(s) ||
        (inv.business?.businessName || "").toLowerCase().includes(s)
      );
    }
    return true;
  });

  function exportCsv() {
    const header = "Invoice #,Business,Owner,Property,Billing Month,Total (NPR),Paid (NPR),Balance (NPR),Status";
    const rows = filtered.map((inv) => {
      const bal = Math.max(0, inv.totalAmount - inv.paidAmount);
      return [
        inv.invoiceNumber,
        inv.business?.businessName || "Personal",
        inv.organizationId?.name || "",
        inv.propertyId?.name || "",
        inv.billingMonth,
        inv.totalAmount,
        inv.paidAmount,
        bal,
        inv.status,
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",");
    });
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `rentsathi-expense-statement-${businessId}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function shareInvoice(id: string, num: string) {
    const url = `${window.location.origin}/pay/${id}`;
    if (navigator.share) {
      await navigator.share({ title: `Rent Invoice ${num}`, url }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(url).catch(() => {});
    }
  }

  return (
    <TenantShell
      title="My Bills & Invoices"
      subtitle="Switch between all rentals, personal rentals, or any business profile."
      userEmail={email}
    >
      {/* Workspace Switcher & Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={businessId}
            onChange={(e) => setBusinessId(e.target.value)}
            className="rounded-xl border border-[#0F766E]/40 bg-[#F0F9F7] text-[#0F766E] px-3.5 py-2 text-sm font-semibold"
          >
            <option value="all">All Businesses & Rentals</option>
            <option value="personal">Personal Rentals</option>
            {businesses.map((b) => (
              <option key={b._id} value={b._id}>
                Business: {b.businessName} ({b.rentalsCount})
              </option>
            ))}
          </select>
          <Link href="/tenant/businesses" className="text-xs font-semibold text-[#0F766E] hover:underline px-2">
            Manage Businesses
          </Link>
        </div>
        <button
          onClick={exportCsv}
          disabled={filtered.length === 0}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC] disabled:opacity-50"
        >
          <FileSpreadsheet className="w-4 h-4 text-[#0F766E]" /> Export Statement (CSV)
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white border border-[#E2E8F0] p-4"><p className="text-xs text-[#64748B]">Total Invoiced</p><p className="text-xl font-bold mt-1 tabular-nums">{fmt(summary.totalInvoiced)}</p></div>
        <div className="rounded-xl bg-white border border-[#E2E8F0] p-4"><p className="text-xs text-[#64748B]">Total Paid</p><p className="text-xl font-bold text-[#0F766E] mt-1 tabular-nums">{fmt(summary.totalPaid)}</p></div>
        <div className="rounded-xl bg-white border border-[#E2E8F0] p-4"><p className="text-xs text-[#64748B]">Outstanding</p><p className={`text-xl font-bold mt-1 tabular-nums ${summary.totalOutstanding === 0 ? "text-emerald-600" : "text-red-600"}`}>{fmt(summary.totalOutstanding)}</p></div>
        <div className="rounded-xl bg-white border border-[#E2E8F0] p-4"><p className="text-xs text-[#64748B]">Overdue</p><p className="text-xl font-bold text-amber-600 mt-1 tabular-nums">{fmt(summary.overdueAmount)}</p></div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                tab === t ? "bg-[#0F766E] text-white border-[#0F766E]" : "bg-white text-[#475569] border-[#E2E8F0]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search invoice, business, month..."
          className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-sm"
        />
      </div>

      <div className="rounded-2xl bg-white border border-[#E2E8F0] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#F8FAFC] text-[#475569] text-xs uppercase border-b border-[#E2E8F0]">
            <tr>
              <th className="text-left p-3.5">Invoice</th>
              <th className="text-left p-3.5">Business</th>
              <th className="text-left p-3.5">Owner / Property</th>
              <th className="text-left p-3.5">Total</th>
              <th className="text-left p-3.5">Balance</th>
              <th className="text-left p-3.5">Status</th>
              <th className="text-right p-3.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {loading ? (
              <tr><td colSpan={7} className="p-8 text-center text-[#64748B]">Loading bills...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={7} className="p-8 text-center text-[#64748B]">No invoices found for this workspace.</td></tr>
            ) : (
              filtered.map((inv) => {
                const due = Math.max(0, inv.totalAmount - inv.paidAmount);
                return (
                  <tr key={inv._id}>
                    <td className="p-3.5">
                      <p className="font-mono font-semibold text-xs text-[#101828]">{inv.invoiceNumber}</p>
                      <p className="text-xs text-[#64748B]">{inv.billingMonth}</p>
                    </td>
                    <td className="p-3.5 text-xs">
                      <span className="px-2 py-0.5 rounded-full bg-[#F0F9F7] text-[#0F766E] font-semibold">
                        {inv.business?.businessName || "Personal"}
                      </span>
                    </td>
                    <td className="p-3.5 text-xs">
                      <p className="font-medium text-[#101828]">{inv.propertyId?.name || "—"}</p>
                      <p className="text-[#64748B]">{inv.organizationId?.name || ""}</p>
                    </td>
                    <td className="p-3.5 font-semibold tabular-nums">{fmt(inv.totalAmount)}</td>
                    <td className="p-3.5 font-bold tabular-nums text-[#0F766E]">{fmt(due)}</td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        inv.status === "PAID" ? "bg-emerald-50 text-emerald-700" : inv.status === "OVERDUE" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"
                      }`}>
                        {inv.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                      {due > 0 && (
                        <Link href={`/pay/${inv._id}`} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold">
                          <QrCode className="w-3 h-3" /> Pay
                        </Link>
                      )}
                      <a href={`/api/invoices/${inv._id}/pdf?inline=1`} target="_blank" rel="noreferrer" className="inline-flex items-center p-1.5 rounded-lg border border-[#E2E8F0] text-[#475569]" title="Preview PDF">
                        <Eye className="w-3.5 h-3.5" />
                      </a>
                      <a href={`/api/invoices/${inv._id}/pdf`} className="inline-flex items-center p-1.5 rounded-lg border border-[#E2E8F0] text-[#475569]" title="Download PDF">
                        <Download className="w-3.5 h-3.5" />
                      </a>
                      <button onClick={() => shareInvoice(inv._id, inv.invoiceNumber)} className="inline-flex items-center p-1.5 rounded-lg border border-[#E2E8F0] text-[#475569]" title="Share">
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </TenantShell>
  );
}
