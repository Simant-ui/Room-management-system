"use client";

import { useEffect, useState } from "react";
import { SuperAdminShell } from "@/components/SuperAdminShell";

interface Plan {
  _id: string;
  code: string;
  name: string;
  monthlyPriceNpr: number;
  annualPriceNpr: number;
  maxUnits: number;
  maxProperties: number;
  maxStaff: number;
  features: string[];
}

export default function AdminPlansPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState({
    code: "",
    name: "",
    monthlyPriceNpr: 0,
    annualPriceNpr: 0,
    maxUnits: 10,
    maxProperties: 2,
    maxStaff: 2,
    featuresText: "Automatic billing, PDF invoices",
  });

  async function load() {
    const res = await fetch("/api/admin/plans");
    if (res.ok) setPlans((await res.json()).items || []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/admin/plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: form.code,
        name: form.name,
        monthlyPriceNpr: form.monthlyPriceNpr,
        annualPriceNpr: form.annualPriceNpr,
        maxUnits: form.maxUnits,
        maxProperties: form.maxProperties,
        maxStaff: form.maxStaff,
        features: form.featuresText.split(",").map((s) => s.trim()).filter(Boolean),
      }),
    });
    if (res.ok) {
      setMsg("Subscription plan saved.");
      await load();
    } else setMsg("Failed to save plan.");
  }

  return (
    <SuperAdminShell
      title="Subscription Plans Management"
      subtitle="Configure SaaS pricing, unit limits, property limits, and features without code changes."
    >
      {msg && <div className="rounded-lg border bg-accent text-accent-foreground px-4 py-2.5 text-sm">{msg}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {plans.map((p) => (
          <div key={p._id} className="rounded-xl border bg-card p-5 space-y-2 shadow-sm">
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-muted">{p.code}</span>
            <h3 className="font-bold text-base">{p.name}</h3>
            <p className="text-xl font-bold text-primary">NPR {p.monthlyPriceNpr}/mo</p>
            <p className="text-xs text-muted-foreground">
              Annual: NPR {p.annualPriceNpr} • Units: {p.maxUnits === -1 ? "Unlimited" : p.maxUnits}
            </p>
            <ul className="text-xs space-y-1 pt-2 border-t text-muted-foreground">
              {p.features.map((f) => <li key={f}>• {f}</li>)}
            </ul>
          </div>
        ))}
      </div>

      <form onSubmit={handleSave} className="rounded-xl border bg-card p-6 grid grid-cols-1 md:grid-cols-3 gap-4 shadow-sm">
        <h2 className="md:col-span-3 font-semibold text-base">Create / Update Plan</h2>
        <input required placeholder="Code (e.g. ENTERPRISE)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
        <input required placeholder="Plan Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
        <input type="number" min={0} placeholder="Monthly Price (NPR)" value={form.monthlyPriceNpr} onChange={(e) => setForm({ ...form, monthlyPriceNpr: Number(e.target.value) })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
        <input type="number" min={0} placeholder="Annual Price (NPR)" value={form.annualPriceNpr} onChange={(e) => setForm({ ...form, annualPriceNpr: Number(e.target.value) })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
        <input type="number" placeholder="Max Units (-1 = unlimited)" value={form.maxUnits} onChange={(e) => setForm({ ...form, maxUnits: Number(e.target.value) })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
        <input type="number" placeholder="Max Staff (-1 = unlimited)" value={form.maxStaff} onChange={(e) => setForm({ ...form, maxStaff: Number(e.target.value) })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
        <input placeholder="Features (comma separated)" value={form.featuresText} onChange={(e) => setForm({ ...form, featuresText: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background md:col-span-3" />
        <div className="md:col-span-3">
          <button type="submit" className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">Save Plan</button>
        </div>
      </form>
    </SuperAdminShell>
  );
}
