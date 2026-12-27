"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";

interface Agreement {
  _id: string;
  agreementNumber: string;
  unitNumber: string;
  language: string;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  securityDeposit: number;
  status: string;
  tenantId?: { fullName: string; phone: string };
  propertyId?: { name: string };
}

interface TenantOpt {
  _id: string;
  fullName: string;
  unitNumber: string;
  monthlyRent: number;
  securityDeposit: number;
}

export default function AgreementsPage() {
  const [items, setItems] = useState<Agreement[]>([]);
  const [tenants, setTenants] = useState<TenantOpt[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    tenantId: "",
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
    monthlyRent: 15000,
    securityDeposit: 15000,
    paymentDueDay: 5,
    noticePeriodDays: 30,
    annualIncrementPercent: 5,
    language: "EN",
    terms: "Standard residential rental agreement governed by mutual terms.",
  });

  async function load() {
    const [aRes, tRes] = await Promise.all([
      fetch("/api/agreements"),
      fetch("/api/tenants?limit=50"),
    ]);
    if (aRes.ok) setItems((await aRes.json()).items || []);
    if (tRes.ok) {
      const list = (await tRes.json()).items || [];
      setTenants(list);
      if (list[0] && !form.tenantId) {
        setForm((f) => ({
          ...f,
          tenantId: list[0]._id,
          monthlyRent: list[0].monthlyRent,
          securityDeposit: list[0].securityDeposit,
        }));
      }
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    const res = await fetch("/api/agreements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Failed to create agreement");
      return;
    }
    setMsg("Rental agreement created and logged.");
    setShowForm(false);
    await load();
  }

  return (
    <DashboardShell
      title="Rental Agreements"
      subtitle="Manage English & Nepali rental contracts with overlap prevention and expiry tracking."
    >
      <div className="flex justify-end">
        <button onClick={() => setShowForm((s) => !s)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">
          <Plus className="w-4 h-4" /> Create Agreement
        </button>
      </div>

      {msg && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{msg}</div>}
      {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      {showForm && (
        <form onSubmit={handleCreate} className="rounded-xl border bg-card p-6 grid grid-cols-1 md:grid-cols-3 gap-4 shadow-sm">
          <select
            required
            value={form.tenantId}
            onChange={(e) => {
              const t = tenants.find((x) => x._id === e.target.value);
              setForm({
                ...form,
                tenantId: e.target.value,
                monthlyRent: t?.monthlyRent ?? form.monthlyRent,
                securityDeposit: t?.securityDeposit ?? form.securityDeposit,
              });
            }}
            className="rounded-lg border px-3 py-2 text-sm bg-background"
          >
            <option value="">Select Tenant</option>
            {tenants.map((t) => <option key={t._id} value={t._id}>{t.fullName} (Unit {t.unitNumber})</option>)}
          </select>
          <input type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <input type="date" required value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <input type="number" min={0} placeholder="Monthly Rent (NPR)" value={form.monthlyRent} onChange={(e) => setForm({ ...form, monthlyRent: Number(e.target.value) })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <input type="number" min={0} placeholder="Security Deposit (NPR)" value={form.securityDeposit} onChange={(e) => setForm({ ...form, securityDeposit: Number(e.target.value) })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <select value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background">
            <option value="EN">English Template</option>
            <option value="NE">Nepali Template</option>
          </select>
          <textarea rows={3} value={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background md:col-span-3" />
          <div className="md:col-span-3">
            <button type="submit" className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">Save Agreement</button>
          </div>
        </form>
      )}

      <div className="rounded-xl border bg-card overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">Agreement #</th>
              <th className="p-3">Tenant / Property</th>
              <th className="p-3">Term</th>
              <th className="p-3">Rent / Deposit</th>
              <th className="p-3">Lang</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No rental agreements yet.</td></tr>
            ) : (
              items.map((a) => (
                <tr key={a._id} className="border-b last:border-0">
                  <td className="p-3 font-mono text-xs">{a.agreementNumber}</td>
                  <td className="p-3">
                    <p className="font-medium">{a.tenantId?.fullName}</p>
                    <p className="text-xs text-muted-foreground">{a.propertyId?.name} • Unit {a.unitNumber}</p>
                  </td>
                  <td className="p-3 text-xs">
                    {new Date(a.startDate).toISOString().slice(0, 10)} → {new Date(a.endDate).toISOString().slice(0, 10)}
                  </td>
                  <td className="p-3 text-xs tabular-nums">
                    <p className="font-semibold">NPR {a.monthlyRent.toLocaleString()}</p>
                    <p className="text-muted-foreground">Dep: NPR {a.securityDeposit.toLocaleString()}</p>
                  </td>
                  <td className="p-3 text-xs">{a.language}</td>
                  <td className="p-3"><span className="px-2 py-0.5 rounded bg-accent text-accent-foreground text-xs font-medium">{a.status}</span></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
