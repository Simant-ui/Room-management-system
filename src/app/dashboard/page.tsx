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
    occupancyRate: number;
  };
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
      <div className="min-h-screen flex items-center justify-center p-6 bg-background">
        <div className="rounded-xl border bg-card p-8 text-center max-w-md shadow-sm">
          <Building2 className="w-10 h-10 text-primary mx-auto mb-3" />
          <h1 className="text-xl font-bold mb-2">Owner Sign-In Required</h1>
          <p className="text-sm text-muted-foreground mb-6">
            Sign in with your property owner account to access RentSathi.
          </p>
          <Link href="/login" className="px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  const k = stats?.kpis;

  const cards = [
    { label: "Properties", value: k ? `${k.properties}` : "—", sub: k ? `${k.occupancyRate}% Occupancy` : "", icon: Building2, href: "/dashboard/properties" },
    { label: "Active Tenants", value: k ? `${k.activeTenants}` : "—", sub: k ? `${k.vacantUnits} Vacant Units` : "", icon: Users, href: "/dashboard/tenants" },
    { label: "Expected Rent", value: k ? fmt(k.expectedRent) : "—", sub: "Active leases", icon: TrendingUp, href: "/dashboard/invoices" },
    { label: "Collected Rent", value: k ? fmt(k.collectedRent) : "—", sub: "Verified receipts", icon: Wallet, href: "/dashboard/accounting" },
    { label: "Outstanding Rent", value: k ? fmt(k.outstandingRent) : "—", sub: k ? `${k.overdueInvoices} Overdue` : "", icon: AlertCircle, href: "/dashboard/collections" },
    { label: "Monthly Expenses", value: k ? fmt(k.totalExpenses) : "—", sub: "Approved expenses", icon: Receipt, href: "/dashboard/expenses" },
    { label: "Pending Verifications", value: k ? `${k.pendingVerifications}` : "—", sub: "Static QR proofs", icon: ShieldCheck, href: "/dashboard/payments/verifications" },
    { label: "Open Maintenance", value: k ? `${k.pendingMaintenance}` : "—", sub: "Needs attention", icon: Wrench, href: "/dashboard/maintenance" },
  ];

  const quickActions = [
    { label: "Add Property", href: "/dashboard/properties" },
    { label: "Manage Rooms", href: "/dashboard/units" },
    { label: "Add Tenant", href: "/dashboard/tenants" },
    { label: "Create Invoice", href: "/dashboard/invoices" },
    { label: "Verify Payments", href: "/dashboard/payments/verifications" },
    { label: "Fonepay Setup", href: "/dashboard/settings/payment-gateways/fonepay" },
    { label: "Add Expense", href: "/dashboard/expenses" },
    { label: "General Ledger", href: "/dashboard/accounting" },
  ];

  return (
    <DashboardShell
      title="Executive Overview"
      subtitle="Live MongoDB statistics, financial summary, and quick operational actions."
    >
      {/* Property Switcher + Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {quickActions.map((a) => (
            <Link
              key={a.label}
              href={a.href}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border bg-card hover:bg-accent hover:text-accent-foreground text-xs font-medium transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-primary" /> {a.label}
            </Link>
          ))}
        </div>
        <select
          value={selectedProperty}
          onChange={(e) => setSelectedProperty(e.target.value)}
          className="rounded-lg border bg-card px-3 py-1.5 text-xs font-medium"
        >
          <option value="">All Properties (Consolidated)</option>
          {(stats?.propertiesList || []).map((p) => (
            <option key={p._id} value={p._id}>{p.name}</option>
          ))}
        </select>
      </div>

      {/* KPI Grid (clickable cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="rounded-xl border bg-card p-5 shadow-sm hover:border-primary/40 transition-colors block">
            <div className="flex items-center justify-between text-muted-foreground mb-2">
              <span className="text-xs font-medium uppercase tracking-wide">{c.label}</span>
              <span className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center text-primary">
                <c.icon className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-bold tabular-nums">{c.value}</p>
            {c.sub && <p className="text-xs text-muted-foreground mt-1">{c.sub}</p>}
          </Link>
        ))}
      </div>

      {/* Chart + Recent Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border bg-card p-6 shadow-sm">
          <h2 className="font-semibold text-base mb-1">Financial Overview (NPR)</h2>
          <p className="text-xs text-muted-foreground mb-4">Expected rent vs collected, outstanding, and expenses</p>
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

        <div className="rounded-xl border bg-card p-6 shadow-sm flex flex-col">
          <h2 className="font-semibold text-base mb-4">Recent Verified Payments</h2>
          {!stats || stats.recentPayments.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground text-center py-8">
              No verified payments yet.
            </div>
          ) : (
            <div className="space-y-3">
              {stats.recentPayments.map((p) => (
                <div key={p._id} className="flex items-center justify-between text-sm border-b last:border-0 pb-2.5 last:pb-0">
                  <div>
                    <p className="font-medium">{p.tenantId?.fullName || "Tenant"}</p>
                    <p className="text-xs text-muted-foreground font-mono">{p.receiptNumber} • {p.method}</p>
                  </div>
                  <span className="font-semibold text-[#16A34A] tabular-nums">{fmt(p.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
