"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Building2,
  DoorOpen,
  Wallet,
  ShieldAlert,
  LifeBuoy,
  Wrench,
  Activity,
  Database,
  Server,
} from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { SuperAdminShell } from "@/components/SuperAdminShell";

interface OverviewResponse {
  kpis: {
    totalUsers: number;
    owners: number;
    managers: number;
    tenants: number;
    totalOrganizations: number;
    activeSubs: number;
    trialSubs: number;
    properties: number;
    totalUnits: number;
    occupiedUnits: number;
    vacantUnits: number;
    activeTenants: number;
    invoices: number;
    rentalPaymentsTrackedNpr: number;
    rentalPaymentCount: number;
    pendingVerifications: number;
    pendingMaintenance: number;
    openTickets: number;
  };
  roleChart: Array<{ name: string; value: number }>;
  health: {
    mongodb: { ok: boolean; latencyMs: number };
    redis: { ok: boolean; latencyMs: number };
    cpus: number;
    memoryUsagePercent: number;
    usedMemoryMb: number;
    totalMemoryMb: number;
  };
  recentAudit: Array<{
    _id: string;
    actorEmail?: string;
    action: string;
    resource: string;
    createdAt: string;
  }>;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/overview")
      .then(async (r) => {
        if (!r.ok) {
          setError("Super Admin session required. Please sign in at /admin.");
          return;
        }
        setData(await r.json());
      })
      .catch(() => setError("Failed to load platform overview."));
  }, []);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8FAFC]">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 max-w-md text-center shadow-sm">
          <ShieldAlert className="w-10 h-10 text-[#DC2626] mx-auto mb-3" />
          <h1 className="text-xl font-bold mb-2">Restricted Area</h1>
          <p className="text-sm text-[#64748B] mb-6">{error}</p>
          <Link href="/admin" className="px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-semibold">
            Go to Super Admin Login
          </Link>
        </div>
      </div>
    );
  }

  const k = data?.kpis;
  const kpiCards = [
    { label: "Registered Users", value: k?.totalUsers ?? "—", sub: k ? `${k.owners} Owners • ${k.tenants} Tenants` : "", icon: Users },
    { label: "Organizations", value: k?.totalOrganizations ?? "—", sub: k ? `${k.activeSubs} Active • ${k.trialSubs} Trial` : "", icon: Building2 },
    { label: "Properties & Units", value: k?.properties ?? "—", sub: k ? `${k.occupiedUnits} Occupied • ${k.vacantUnits} Vacant` : "", icon: DoorOpen },
    { label: "Owner Rent Tracked", value: k ? `NPR ${k.rentalPaymentsTrackedNpr.toLocaleString()}` : "—", sub: k ? `${k.rentalPaymentCount} receipts (not platform revenue)` : "", icon: Wallet },
    { label: "Pending Verifications", value: k?.pendingVerifications ?? "—", sub: "Static QR proofs", icon: ShieldAlert },
    { label: "Open Support Tickets", value: k?.openTickets ?? "—", sub: "Customer center", icon: LifeBuoy },
    { label: "Open Maintenance", value: k?.pendingMaintenance ?? "—", sub: "Active tickets", icon: Wrench },
    { label: "Invoices Issued", value: k?.invoices ?? "—", sub: "Platform-wide", icon: Activity },
  ];

  return (
    <SuperAdminShell
      title="Platform Executive Dashboard"
      subtitle="Live platform aggregations across all organizations, properties, users, and infrastructure."
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((c) => (
          <div key={c.label} className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between text-muted-foreground mb-2">
              <span className="text-xs font-medium uppercase tracking-wide">{c.label}</span>
              <span className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center text-primary">
                <c.icon className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-bold tabular-nums">{c.value}</p>
            {c.sub && <p className="text-[11px] text-muted-foreground mt-1">{c.sub}</p>}
          </div>
        ))}
      </div>

      {data && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border bg-card p-5 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase">MongoDB Status</p>
              <p className="text-lg font-bold">{data.health.mongodb.ok ? "Healthy" : "Offline"}</p>
              <p className="text-xs text-muted-foreground">{data.health.mongodb.latencyMs}ms latency</p>
            </div>
            <Database className="w-7 h-7 text-primary" />
          </div>
          <div className="rounded-xl border bg-card p-5 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase">Redis Status</p>
              <p className="text-lg font-bold">{data.health.redis.ok ? "Healthy" : "Offline"}</p>
              <p className="text-xs text-muted-foreground">{data.health.redis.latencyMs}ms latency</p>
            </div>
            <Activity className="w-7 h-7 text-primary" />
          </div>
          <div className="rounded-xl border bg-card p-5 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase">Server Memory</p>
              <p className="text-lg font-bold">{data.health.memoryUsagePercent}%</p>
              <p className="text-xs text-muted-foreground">
                {data.health.usedMemoryMb} MB / {data.health.totalMemoryMb} MB ({data.health.cpus} vCPU)
              </p>
            </div>
            <Server className="w-7 h-7 text-primary" />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border bg-card p-6 shadow-sm">
          <h2 className="font-semibold text-base mb-1">Users by Role</h2>
          <p className="text-xs text-muted-foreground mb-4">Live distribution across RentSathi accounts</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.roleChart || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis fontSize={12} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#0F766E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-base">Recent Audit Events</h2>
            <Link href="/admin/audit-logs" className="text-xs text-primary hover:underline">View all</Link>
          </div>
          {!data || data.recentAudit.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">No audit events recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {data.recentAudit.slice(0, 6).map((a) => (
                <div key={a._id} className="border-b last:border-0 pb-2 last:pb-0 text-xs">
                  <p className="font-semibold font-mono">{a.action}</p>
                  <p className="text-muted-foreground">{a.actorEmail || "system"} • {a.resource}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </SuperAdminShell>
  );
}
