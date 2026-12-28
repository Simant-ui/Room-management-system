"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { TenantShell } from "@/components/TenantShell";
import {
  Home,
  FileText,
  CreditCard,
  Building2,
  QrCode,
  Download,
  Eye,
  Share2,
  Wrench,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Wallet,
} from "lucide-react";

interface TenantPortalData {
  user: { name: string; email: string; role: string };
  rentals: Array<{
    _id: string;
    unitNumber: string;
    monthlyRent: number;
    securityDeposit: number;
    status: string;
    propertyId?: { name: string; address: string; city: string };
    organizationId?: { name: string };
  }>;
  invoices: Array<{
    _id: string;
    invoiceNumber: string;
    billingMonth: string;
    dueDate?: string;
    totalAmount: number;
    paidAmount: number;
    status: string;
    propertyId?: { name: string };
  }>;
  summary: {
    totalRentals: number;
    totalMonthlyRent: number;
    totalInvoiced: number;
    totalPaid: number;
    totalOutstanding: number;
    overdueAmount: number;
    totalDeposits: number;
    pendingVerifications: number;
    openMaintenance: number;
  };
}

const fmt = (n: number) => `NPR ${Number(n || 0).toLocaleString("en-NP", { maximumFractionDigits: 0 })}`;

export default function TenantPortalPage() {
  const [data, setData] = useState<TenantPortalData | null>(null);
  const [authError, setAuthError] = useState(false);

  function loadData() {
    fetch("/api/tenant/rentals")
      .then(async (r) => {
        if (r.status === 401) {
          setAuthError(true);
          return;
        }
        if (r.ok) setData(await r.json());
      })
      .catch(() => {});
  }

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 30000); // Auto-refresh for live invoice sync
    return () => clearInterval(timer);
  }, []);

  async function shareInvoice(id: string, num: string) {
    const url = `${window.location.origin}/pay/${id}`;
    if (navigator.share) {
      await navigator.share({ title: `Rent Invoice ${num}`, url }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(url).catch(() => {});
    }
  }

  if (authError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8FAFC]">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 max-w-md text-center shadow-sm space-y-4">
          <Building2 className="w-10 h-10 text-[#0F766E] mx-auto" />
          <h1 className="text-xl font-bold text-[#101828]">Tenant Sign-In Required</h1>
          <p className="text-sm text-[#64748B]">
            Sign in to view your rentals, bills, payment receipts, and Fonepay QR payment pages.
          </p>
          <Link href="/tenant/login" className="inline-block px-5 py-2.5 rounded-xl bg-[#0F766E] text-white text-sm font-semibold">
            Go to Tenant Login
          </Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <TenantShell>
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-12 text-center text-sm text-[#64748B]">
          Loading your tenant workspace...
        </div>
      </TenantShell>
    );
  }

  const latestUnpaid = data.invoices.find((i) => Math.max(0, i.totalAmount - i.paidAmount) > 0);
  const outstanding = data.summary.totalOutstanding;

  return (
    <TenantShell userEmail={data.user.email}>
      {/* Welcome Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-[#F0F9F7] via-white to-[#E6F7F4] border border-[#CCFBF1] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#CCFBF1] text-[#0F766E] text-[11px] font-bold">
            TENANT WORKSPACE
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#101828]">
            Welcome back, {data.user.name}
          </h1>
          <p className="text-sm text-[#475569]">
            {data.rentals[0]
              ? `${data.rentals[0].propertyId?.name || "Property"} • Unit ${data.rentals[0].unitNumber}`
              : data.user.email}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/tenant/bills" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold">
            <QrCode className="w-3.5 h-3.5" /> Pay Rent
          </Link>
          <Link href="/tenant/maintenance" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E2E8F0] bg-white text-[#334155] text-xs font-semibold hover:bg-[#F8FAFC]">
            <Wrench className="w-3.5 h-3.5" /> Report Issue
          </Link>
        </div>
      </div>

      {/* KPI Summary Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-5">
          <p className="text-xs font-semibold text-[#64748B] flex items-center gap-1.5"><Home className="w-3.5 h-3.5 text-[#0F766E]" /> Active Rentals</p>
          <p className="text-2xl font-extrabold text-[#101828] mt-1">{data.summary.totalRentals}</p>
          <p className="text-xs text-[#64748B] mt-0.5">{fmt(data.summary.totalMonthlyRent)} / mo</p>
        </div>
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-5">
          <p className="text-xs font-semibold text-[#64748B] flex items-center gap-1.5">
            {outstanding === 0 ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <AlertCircle className="w-3.5 h-3.5 text-red-600" />}
            Outstanding Balance
          </p>
          <p className={`text-2xl font-extrabold tabular-nums mt-1 ${outstanding === 0 ? "text-emerald-600" : "text-red-600"}`}>
            {fmt(outstanding)}
          </p>
          <p className="text-xs text-[#64748B] mt-0.5">{outstanding === 0 ? "All caught up!" : "Due across active bills"}</p>
        </div>
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-5">
          <p className="text-xs font-semibold text-[#64748B] flex items-center gap-1.5"><Wallet className="w-3.5 h-3.5 text-[#0F766E]" /> Total Paid</p>
          <p className="text-2xl font-extrabold text-[#0F766E] tabular-nums mt-1">{fmt(data.summary.totalPaid)}</p>
          <p className="text-xs text-[#64748B] mt-0.5">{data.summary.pendingVerifications} pending verification</p>
        </div>
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-5">
          <p className="text-xs font-semibold text-[#64748B] flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-[#0F766E]" /> Security Deposit</p>
          <p className="text-2xl font-extrabold text-[#101828] tabular-nums mt-1">{fmt(data.summary.totalDeposits)}</p>
          <p className="text-xs text-[#64748B] mt-0.5">{data.summary.openMaintenance} open requests</p>
        </div>
      </div>

      {/* Current Rent Bill Highlight */}
      {latestUnpaid ? (
        <div className="rounded-2xl bg-white border border-[#0F766E]/30 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
          <div className="space-y-1">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-bold">
              CURRENT BILL • {latestUnpaid.status}
            </span>
            <h2 className="text-lg font-bold text-[#101828]">
              {latestUnpaid.invoiceNumber} — {latestUnpaid.billingMonth}
            </h2>
            <p className="text-sm text-[#475569]">
              {latestUnpaid.propertyId?.name || "Rental Property"} • Remaining:{" "}
              <span className="font-bold text-[#0F766E] tabular-nums">
                {fmt(Math.max(0, latestUnpaid.totalAmount - latestUnpaid.paidAmount))}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/pay/${latestUnpaid._id}`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F766E] text-white text-xs font-semibold">
              <QrCode className="w-3.5 h-3.5" /> Pay Rent
            </Link>
            <a href={`/api/invoices/${latestUnpaid._id}/pdf?inline=1`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#334155]">
              <Eye className="w-3.5 h-3.5" /> Preview
            </a>
            <a href={`/api/invoices/${latestUnpaid._id}/pdf`} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#334155]">
              <Download className="w-3.5 h-3.5" /> PDF
            </a>
            <button onClick={() => shareInvoice(latestUnpaid._id, latestUnpaid.invoiceNumber)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#334155]">
              <Share2 className="w-3.5 h-3.5" /> Share
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-[#F0F9F7] border border-[#CCFBF1] p-5 flex items-center gap-3 text-sm text-[#0F766E] font-medium">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          You have no unpaid rent bills right now.
        </div>
      )}

      {/* Quick Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-[#101828]">My Rentals</h2>
            <Link href="/tenant/rentals" className="text-xs font-semibold text-[#0F766E] hover:underline">View All</Link>
          </div>
          {data.rentals.length === 0 ? (
            <p className="text-sm text-[#64748B] py-4">No rentals linked to {data.user.email} yet.</p>
          ) : (
            data.rentals.map((r) => (
              <div key={r._id} className="rounded-xl border border-[#E2E8F0] p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm text-[#101828]">{r.propertyId?.name} — Unit {r.unitNumber}</p>
                  <p className="text-xs text-[#64748B]">{r.organizationId?.name} • {r.propertyId?.city}</p>
                </div>
                <p className="font-bold text-sm text-[#0F766E] tabular-nums">{fmt(r.monthlyRent)}/mo</p>
              </div>
            ))
          )}
        </section>

        <section className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-[#101828]">Quick Actions</h2>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs font-semibold">
            <Link href="/tenant/bills" className="rounded-xl border border-[#E2E8F0] hover:border-[#0F766E]/40 p-3.5 flex items-center gap-2"><FileText className="w-4 h-4 text-[#0F766E]" /> My Bills</Link>
            <Link href="/tenant/payments" className="rounded-xl border border-[#E2E8F0] hover:border-[#0F766E]/40 p-3.5 flex items-center gap-2"><CreditCard className="w-4 h-4 text-[#0F766E]" /> Payment History</Link>
            <Link href="/tenant/agreements" className="rounded-xl border border-[#E2E8F0] hover:border-[#0F766E]/40 p-3.5 flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-[#0F766E]" /> Agreements</Link>
            <Link href="/tenant/maintenance" className="rounded-xl border border-[#E2E8F0] hover:border-[#0F766E]/40 p-3.5 flex items-center gap-2"><Wrench className="w-4 h-4 text-[#0F766E]" /> Report Problem</Link>
          </div>
        </section>
      </div>
    </TenantShell>
  );
}
