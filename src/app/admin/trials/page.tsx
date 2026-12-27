"use client";

import { useEffect, useState } from "react";
import { SuperAdminShell } from "@/components/SuperAdminShell";
import { PLATFORM_FEATURES } from "@/services/entitlements";

interface OrgRow {
  _id: string;
  name: string;
  slug: string;
  plan: string;
  organizationStatus: "ACTIVE" | "READ_ONLY" | "SUSPENDED";
  subscriptionStatus: string;
  subscriptionEndsAt?: string;
  remainingDays: number | null;
  isLifetime: boolean;
  isComplimentary: boolean;
  statusReason?: string;
  customLimits?: { maxProperties?: number; maxUnits?: number; maxStaff?: number };
  featureOverrides?: Record<string, boolean>;
  usage: { properties: number; units: number; tenants: number; users: number };
}

interface Summary {
  totalOrgs: number;
  activeTrials: number;
  expiringIn7Days: number;
  activePaid: number;
  lifetimeOrComp: number;
  suspended: number;
}

export default function AdminTrialsPage() {
  const [items, setItems] = useState<OrgRow[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [selected, setSelected] = useState<OrgRow | null>(null);
  const [reason, setReason] = useState("");
  const [days, setDays] = useState(30);
  const [plan, setPlan] = useState("PRO");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function load() {
    const res = await fetch("/api/admin/organizations");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items || []);
      setSummary(data.summary || null);
      if (selected) {
        const refreshed = (data.items || []).find((x: OrgRow) => x._id === selected._id);
        if (refreshed) setSelected(refreshed);
      }
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function applyAction(orgId: string, payload: Record<string, unknown>) {
    setMsg("");
    setErr("");
    const res = await fetch(`/api/admin/organizations/${orgId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, reason }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Action failed.");
      return;
    }
    setMsg(`Action ${String(payload.action)} applied & audited.`);
    setReason("");
    await load();
  }

  return (
    <SuperAdminShell
      title="Trials, Subscriptions & Feature Control"
      subtitle="Manage free trials, extensions, pause/resume, lifetime/complimentary access, org status, usage limits, and feature overrides."
    >
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-xl border bg-card p-4"><p className="text-[11px] text-muted-foreground uppercase">Organizations</p><p className="text-2xl font-bold">{summary?.totalOrgs ?? 0}</p></div>
        <div className="rounded-xl border bg-card p-4"><p className="text-[11px] text-muted-foreground uppercase">Active Trials</p><p className="text-2xl font-bold text-[#0F766E]">{summary?.activeTrials ?? 0}</p></div>
        <div className="rounded-xl border bg-card p-4"><p className="text-[11px] text-muted-foreground uppercase">Expiring ≤ 7d</p><p className="text-2xl font-bold text-[#F59E0B]">{summary?.expiringIn7Days ?? 0}</p></div>
        <div className="rounded-xl border bg-card p-4"><p className="text-[11px] text-muted-foreground uppercase">Active Paid</p><p className="text-2xl font-bold text-[#16A34A]">{summary?.activePaid ?? 0}</p></div>
        <div className="rounded-xl border bg-card p-4"><p className="text-[11px] text-muted-foreground uppercase">Lifetime / Comp</p><p className="text-2xl font-bold">{summary?.lifetimeOrComp ?? 0}</p></div>
        <div className="rounded-xl border bg-card p-4"><p className="text-[11px] text-muted-foreground uppercase">Suspended</p><p className="text-2xl font-bold text-[#DC2626]">{summary?.suspended ?? 0}</p></div>
      </div>

      {msg && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-800">{msg}</div>}
      {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{err}</div>}

      <div className="rounded-xl border bg-card overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">Organization</th>
              <th className="p-3">Org Status</th>
              <th className="p-3">Subscription</th>
              <th className="p-3">Plan</th>
              <th className="p-3">Remaining</th>
              <th className="p-3">Usage (P/U/T)</th>
              <th className="p-3">Manage</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">No organizations yet.</td></tr>
            ) : (
              items.map((o) => (
                <tr key={o._id} className="border-b last:border-0">
                  <td className="p-3">
                    <p className="font-semibold">{o.name}</p>
                    <p className="text-xs text-muted-foreground font-mono">{o.slug}</p>
                  </td>
                  <td className="p-3"><span className={`px-2 py-0.5 rounded text-xs font-medium ${o.organizationStatus === "ACTIVE" ? "bg-green-100 text-green-800" : o.organizationStatus === "READ_ONLY" ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-700"}`}>{o.organizationStatus}</span></td>
                  <td className="p-3 text-xs font-semibold">{o.subscriptionStatus}</td>
                  <td className="p-3 text-xs">{o.plan}</td>
                  <td className="p-3 text-xs tabular-nums">{o.isLifetime ? "Lifetime" : o.remainingDays !== null ? `${o.remainingDays}d` : "—"}</td>
                  <td className="p-3 text-xs tabular-nums">{o.usage.properties} / {o.usage.units} / {o.usage.tenants}</td>
                  <td className="p-3">
                    <button onClick={() => setSelected(o)} className="px-3 py-1 rounded bg-primary text-primary-foreground text-xs font-semibold">
                      Manage
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border bg-card p-6 space-y-5 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-bold text-lg">{selected.name}</h2>
                <p className="text-xs text-muted-foreground">
                  Org: {selected.organizationStatus} • Sub: {selected.subscriptionStatus} • Plan: {selected.plan}
                </p>
              </div>
              <button onClick={() => setSelected(null)} className="px-3 py-1 rounded border text-xs">Close</button>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Admin Reason (recorded in Audit Log)</label>
              <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Extended trial for onboarding" className="w-full rounded-lg border px-3 py-2 text-sm bg-background" />
            </div>

            <div className="space-y-2 border-t pt-4">
              <h3 className="text-xs font-semibold uppercase text-muted-foreground">Free Trial Controls</h3>
              <div className="flex flex-wrap gap-2 items-center">
                <input type="number" min={1} max={365} value={days} onChange={(e) => setDays(Number(e.target.value))} className="w-20 rounded-lg border px-2.5 py-1.5 text-sm bg-background" />
                <button onClick={() => void applyAction(selected._id, { action: "GRANT_TRIAL", days })} className="px-3 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold">Grant {days}d Trial</button>
                <button onClick={() => void applyAction(selected._id, { action: "EXTEND_TRIAL", days })} className="px-3 py-1.5 rounded-lg border text-xs font-medium">Extend +{days}d</button>
                <button onClick={() => void applyAction(selected._id, { action: "PAUSE_TRIAL" })} className="px-3 py-1.5 rounded-lg border text-xs font-medium">Pause Trial</button>
                <button onClick={() => void applyAction(selected._id, { action: "RESUME_TRIAL" })} className="px-3 py-1.5 rounded-lg border text-xs font-medium">Resume Trial</button>
                <button onClick={() => void applyAction(selected._id, { action: "EXPIRE_NOW" })} className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold">Expire Now</button>
              </div>
            </div>

            <div className="space-y-2 border-t pt-4">
              <h3 className="text-xs font-semibold uppercase text-muted-foreground">Plan & Access Grants</h3>
              <div className="flex flex-wrap gap-2 items-center">
                <select value={plan} onChange={(e) => setPlan(e.target.value)} className="rounded-lg border px-2.5 py-1.5 text-sm bg-background">
                  <option value="FREE">FREE</option>
                  <option value="STARTER">STARTER</option>
                  <option value="PRO">PRO</option>
                  <option value="ENTERPRISE">ENTERPRISE</option>
                </select>
                <button onClick={() => void applyAction(selected._id, { action: "SET_PLAN", plan, days })} className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold">Activate Plan ({days}d)</button>
                <button onClick={() => void applyAction(selected._id, { action: "GRANT_LIFETIME" })} className="px-3 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold">Grant Lifetime</button>
                <button onClick={() => void applyAction(selected._id, { action: "GRANT_COMPLIMENTARY", days })} className="px-3 py-1.5 rounded-lg border text-xs font-medium">Complimentary ({days}d)</button>
              </div>
            </div>

            <div className="space-y-2 border-t pt-4">
              <h3 className="text-xs font-semibold uppercase text-muted-foreground">Organization Status</h3>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => void applyAction(selected._id, { action: "SET_ORG_STATUS", organizationStatus: "ACTIVE" })} className="px-3 py-1.5 rounded-lg bg-[#16A34A] text-white text-xs font-semibold">Set Active</button>
                <button onClick={() => void applyAction(selected._id, { action: "SET_ORG_STATUS", organizationStatus: "READ_ONLY" })} className="px-3 py-1.5 rounded-lg bg-[#F59E0B] text-white text-xs font-semibold">Set Read-Only</button>
                <button onClick={() => void applyAction(selected._id, { action: "SET_ORG_STATUS", organizationStatus: "SUSPENDED" })} className="px-3 py-1.5 rounded-lg bg-[#DC2626] text-white text-xs font-semibold">Suspend Org</button>
              </div>
            </div>

            <div className="space-y-2 border-t pt-4">
              <h3 className="text-xs font-semibold uppercase text-muted-foreground">Feature Overrides (toggle per org)</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PLATFORM_FEATURES.map((feat) => {
                  const enabled = selected.featureOverrides?.[feat] !== false;
                  return (
                    <button
                      key={feat}
                      onClick={() =>
                        void applyAction(selected._id, {
                          action: "SET_FEATURE_OVERRIDES",
                          featureOverrides: { [feat]: !enabled },
                        })
                      }
                      className={`text-left px-2.5 py-1.5 rounded border text-[11px] font-medium ${
                        enabled ? "bg-green-50 border-green-200 text-green-800" : "bg-red-50 border-red-200 text-red-700"
                      }`}
                    >
                      {enabled ? "✓" : "✕"} {feat.replace(/_/g, " ")}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </SuperAdminShell>
  );
}
