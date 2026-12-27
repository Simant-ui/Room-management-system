"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";

interface Tenant {
  _id: string;
  fullName: string;
  phone: string;
  email?: string;
  unitNumber: string;
  monthlyRent: number;
  securityDeposit: number;
  status: string;
  propertyId?: { name: string };
}

interface Property {
  _id: string;
  name: string;
}

export default function TenantsPage() {
  const [items, setItems] = useState<Tenant[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    propertyId: "",
    unitNumber: "",
    monthlyRent: 15000,
    securityDeposit: 15000,
    electricityRatePerUnit: 12,
  });

  async function load() {
    const [tRes, pRes] = await Promise.all([
      fetch("/api/tenants?limit=50"),
      fetch("/api/properties?limit=50"),
    ]);
    if (tRes.ok) setItems((await tRes.json()).items || []);
    if (pRes.ok) {
      const pList = (await pRes.json()).items || [];
      setProperties(pList);
      if (pList[0] && !form.propertyId) setForm((f) => ({ ...f, propertyId: pList[0]._id }));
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
    const res = await fetch("/api/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Failed to add tenant");
      return;
    }
    setMsg("Tenant added successfully.");
    setShowForm(false);
    setForm((f) => ({ ...f, fullName: "", phone: "", email: "", unitNumber: "" }));
    await load();
  }

  return (
    <DashboardShell title="Tenants CRM" subtitle="Manage active tenants, deposits, lease rents, and electricity rates.">
      <div className="flex justify-end">
        <button onClick={() => setShowForm((s) => !s)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">
          <Plus className="w-4 h-4" /> Add Tenant
        </button>
      </div>

      {msg && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{msg}</div>}
      {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      {showForm && (
        <form onSubmit={handleCreate} className="rounded-xl border bg-card p-6 grid grid-cols-1 md:grid-cols-2 gap-4 shadow-sm">
          <input required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <input required placeholder="Phone (e.g. 98XXXXXXXX)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <input type="email" placeholder="Email (optional)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <select required value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background">
            <option value="">Select Property</option>
            {properties.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <input required placeholder="Room / Unit Number" value={form.unitNumber} onChange={(e) => setForm({ ...form, unitNumber: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <input type="number" min={0} placeholder="Monthly Rent (NPR)" value={form.monthlyRent} onChange={(e) => setForm({ ...form, monthlyRent: Number(e.target.value) })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <input type="number" min={0} placeholder="Security Deposit (NPR)" value={form.securityDeposit} onChange={(e) => setForm({ ...form, securityDeposit: Number(e.target.value) })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <input type="number" min={0} placeholder="Electricity Rate / Unit" value={form.electricityRatePerUnit} onChange={(e) => setForm({ ...form, electricityRatePerUnit: Number(e.target.value) })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <div className="md:col-span-2">
            <button type="submit" className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">Save Tenant</button>
          </div>
        </form>
      )}

      <div className="rounded-xl border bg-card overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">Tenant</th>
              <th className="p-3">Property / Unit</th>
              <th className="p-3">Phone</th>
              <th className="p-3">Monthly Rent</th>
              <th className="p-3">Deposit</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No tenants recorded yet.</td></tr>
            ) : (
              items.map((t) => (
                <tr key={t._id} className="border-b last:border-0">
                  <td className="p-3 font-medium">{t.fullName}</td>
                  <td className="p-3">{t.propertyId?.name} • Unit {t.unitNumber}</td>
                  <td className="p-3">{t.phone}</td>
                  <td className="p-3 tabular-nums font-semibold">NPR {t.monthlyRent.toLocaleString()}</td>
                  <td className="p-3 tabular-nums">NPR {t.securityDeposit.toLocaleString()}</td>
                  <td className="p-3"><span className="px-2 py-0.5 rounded bg-accent text-accent-foreground text-xs font-medium">{t.status}</span></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
