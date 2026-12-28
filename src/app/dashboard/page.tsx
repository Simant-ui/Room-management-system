"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Users,
  Wallet,
  AlertCircle,
  TrendingUp,
  Receipt,
  ShieldCheck,
  Wrench,
  Plus,
  ArrowRight,
  CheckCircle2,
  Store,
  Sparkles,
  Bell,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { DashboardShell } from "@/components/DashboardShell";

interface StatsResponse {
  profile?: {
    ownerName: string;
    email: string;
    organizationName: string;
    plan: string;
    subscriptionStatus: string;
    trialEndsAt: string | null;
  };
  kpis: {
    properties: number;
    totalUnits: number;
    occupiedUnits: number;
    vacantUnits: number;
    activeTenants: number;
    expectedRent: number;
    collectedRent: number;
    outstandingRent: number;
    overdueInvoices: number;
    totalExpenses: number;
    netRentalIncome: number;
    depositsHeld: number;
    pendingVerifications: number;
    pendingMaintenance: number;
    newInquiries?: number;
    pendingVisits?: number;
    publishedListings?: number;
    occupancyRate: number;
  };
  attention?: Array<{
    label: string;
    count: number;
    href: string;
    tone: "danger" | "warning" | "info";
  }>;
  recentPayments: Array<{
    _id: string;
    receiptNumber: string;
    amount: number;
    method: string;
    paidAt: string;
    tenantId?: { fullName: string; unitNumber: string };
  }>;
  propertiesList?: Array<{ _id: string; name: string }>;
  chart: Array<{ name: string; amount: number }>;
}

const fmt = (n: number) => `NPR ${n.toLocaleString("en-NP", { maximumFractionDigits: 0 })}`;

export default function DashboardPage() {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [selectedProperty, setSelectedProperty] = useState("");
  const [authError, setAuthError] = useState(false);

  useEffect(() => {
    const q = selectedProperty ? `?propertyId=${encodeURIComponent(selectedProperty)}` : "";
    fetch(`/api/dashboard/stats${q}`)
      .then(async (r) => {
        if (r.status === 401 || r.status === 403) {
          setAuthError(true);
          return;
        }
        if (r.ok) setStats(await r.json());
      })
      .catch(() => {});
  }, [selectedProperty]);

  if (authError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8FAFC]">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center max-w-md shadow-sm">
          <Building2 className="w-10 h-10 text-[#0F766E] mx-auto mb-3" />
          <h1 className="text-xl font-bold mb-2 text-[#101828]">Owner Sign-In Required</h1>
          <p className="text-sm text-[#64748B] mb-6">
            Sign in with your property owner account to access your workspace.
          </p>
          <Link href="/owner/login" className="inline-block px-5 py-2.5 rounded-xl bg-[#0F766E] text-white text-sm font-semibold">
            Go to Owner Login
          </Link>
        </div>
      </div>
    );
  }

  const k = stats?.kpis;
  const profile = stats?.profile;
  const attention = stats?.attention || [];

  const cards = [
    { label: "Properties", value: k ? `${k.properties}` : "—", sub: k ? `${k.occupancyRate}% occupancy` : "", icon: Building2, href: "/dashboard/properties" },
    { label: "Active Tenants", value: k ? `${k.activeTenants}` : "—", sub: k ? `${k.vacantUnits} vacant units` : "", icon: Users, href: "/dashboard/tenants" },
    { label: "Expected Rent", value: k ? fmt(k.expectedRent) : "—", sub: "Active agreements", icon: TrendingUp, href: "/dashboard/invoices" },
    { label: "Collected Rent", value: k ? fmt(k.collectedRent) : "—", sub: "Verified payments", icon: Wallet, href: "/dashboard/accounting" },
    { label: "Outstanding Rent", value: k ? fmt(k.outstandingRent) : "—", sub: k ? `${k.overdueInvoices} overdue invoices` : "", icon: AlertCircle, href: "/dashboard/collections" },
    { label: "Expenses", value: k ? fmt(k.totalExpenses) : "—", sub: "Approved expenses", icon: Receipt, href: "/dashboard/expenses" },
    { label: "Pending Proofs", value: k ? `${k.pendingVerifications}` : "—", sub: "QR payment reviews", icon: ShieldCheck, href: "/dashboard/payments/verifications" },
    { label: "Maintenance", value: k ? `${k.pendingMaintenance}` : "—", sub: "Open requests", icon: Wrench, href: "/dashboard/maintenance" },
  ];

  return (
    <DashboardShell>
      {/* Personalized Welcome Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-[#F0F9F7] via-white to-[#E6F7F4] border border-[#CCFBF1] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#CCFBF1] text-[#0F766E] text-[11px] font-bold">
              <Sparkles className="w-3 h-3" /> {profile?.plan || "ACTIVE"} PLAN
            </span>
            <span className="text-xs text-[#64748B]">{profile?.organizationName || "Owner Workspace"}</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#101828]">
            Welcome back, {profile?.ownerName || "Owner"}
          </h1>
          <p className="text-sm text-[#475569]">
            Here is your live overview of properties, rent collection, and tenant activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <select
            value={selectedProperty}
            onChange={(e) => setSelectedProperty(e.target.value)}
            className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#101828]"
          >
            <option value="">All Properties</option>
            {(stats?.propertiesList || []).map((p) => (
              <option key={p._id} value={p._id}>{p.name}</option>
            ))}
          </select>
          <Link
            href="/dashboard/invoices/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Create Invoice
          </Link>
        </div>
      </div>

      {/* Smart Action Center */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#101828] dark:text-white flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#0F766E]" /> Requires Your Attention
          </h2>
          <span className="text-xs text-[#64748B]">
            {attention.length === 0 ? "All clear" : `${attention.length} active item${attention.length > 1 ? "s" : ""}`}
          </span>
        </div>
        {attention.length === 0 ? (
          <div className="rounded-xl bg-[#F0F9F7] border border-[#CCFBF1] px-4 py-3 text-xs text-[#0F766E] flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4" /> Everything is up to date. No urgent tasks pending right now.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {attention.map((a) => (
              <Link
                key={a.label}
                href={a.href}
                className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                  a.tone === "danger"
                    ? "bg-red-50/70 border-red-200 text-red-800 hover:bg-red-50"
                    : a.tone === "warning"
                      ? "bg-amber-50/70 border-amber-200 text-amber-800 hover:bg-amber-50"
                      : "bg-[#F0F9F7] border-[#CCFBF1] text-[#0F766E] hover:bg-[#CCFBF1]/40"
                }`}
              >
                <div>
                  <p className="text-lg font-extrabold leading-none tabular-nums">{a.count}</p>
                  <p className="text-xs font-medium mt-1">{a.label}</p>
                </div>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* KPI Grid (clickable cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <Link
            key={c.label}
            href={c.href}
            className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm hover:border-[#0F766E]/50 hover:shadow-md transition-all block"
          >
            <div className="flex items-center justify-between text-[#64748B] mb-2">
              <span className="text-xs font-semibold uppercase tracking-wide">{c.label}</span>
              <span className="w-8 h-8 rounded-lg bg-[#F0F9F7] flex items-center justify-center text-[#0F766E]">
                <c.icon className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-extrabold tabular-nums text-[#101828] dark:text-white">{c.value}</p>
            {c.sub && <p className="text-xs text-[#64748B] mt-1">{c.sub}</p>}
          </Link>
        ))}
      </div>

      {/* Financial Snapshot & Marketplace Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white border border-[#E2E8F0] p-4">
          <p className="text-[11px] font-semibold text-[#64748B] uppercase">Net Rental Income</p>
          <p className="text-lg font-bold text-[#0F766E] tabular-nums mt-1">{k ? fmt(k.netRentalIncome) : "—"}</p>
        </div>
        <div className="rounded-xl bg-white border border-[#E2E8F0] p-4">
          <p className="text-[11px] font-semibold text-[#64748B] uppercase">Deposits Held</p>
          <p className="text-lg font-bold text-[#101828] tabular-nums mt-1">{k ? fmt(k.depositsHeld) : "—"}</p>
        </div>
        <Link href="/dashboard/marketplace" className="rounded-xl bg-white border border-[#E2E8F0] hover:border-[#0F766E]/40 p-4 block">
          <p className="text-[11px] font-semibold text-[#64748B] uppercase flex items-center gap-1"><Store className="w-3.5 h-3.5 text-[#0F766E]" /> Published Listings</p>
          <p className="text-lg font-bold text-[#101828] tabular-nums mt-1">{k?.publishedListings ?? 0}</p>
        </Link>
        <Link href="/dashboard/marketplace" className="rounded-xl bg-white border border-[#E2E8F0] hover:border-[#0F766E]/40 p-4 block">
          <p className="text-[11px] font-semibold text-[#64748B] uppercase">New Inquiries / Visits</p>
          <p className="text-lg font-bold text-[#0F766E] tabular-nums mt-1">{k?.newInquiries ?? 0} / {k?.pendingVisits ?? 0}</p>
        </Link>
      </div>

      {/* Chart + Recent Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
          <h2 className="font-bold text-base text-[#101828] dark:text-white mb-1">Financial Overview (NPR)</h2>
          <p className="text-xs text-[#64748B] mb-4">Expected rent vs collected, outstanding, and approved expenses</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.chart || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Bar dataKey="amount" fill="#0F766E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-base text-[#101828] dark:text-white">Recent Payments</h2>
            <Link href="/dashboard/accounting" className="text-xs font-semibold text-[#0F766E] hover:underline">
              View All
            </Link>
          </div>
          <div className="space-y-3 flex-1">
            {(stats?.recentPayments || []).length === 0 ? (
              <p className="text-xs text-[#64748B] py-6 text-center">No payments recorded yet.</p>
            ) : (
              stats!.recentPayments.map((p) => (
                <div key={p._id} className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0] last:border-0">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#101828] truncate">
                      {p.tenantId?.fullName || "Tenant"}
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      {p.receiptNumber} • {p.method}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-[#0F766E] tabular-nums shrink-0">
                    {fmt(p.amount)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
