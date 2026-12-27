"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";

interface Asset {
  _id: string;
  assetCode: string;
  name: string;
  category: string;
  unitNumber?: string;
  condition: string;
  purchaseCost?: number;
  warrantyExpiresAt?: string;
  propertyId?: { name: string };
}

interface Property {
  _id: string;
  name: string;
}

export default function AssetsPage() {
  const [items, setItems] = useState<Asset[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    propertyId: "",
    unitNumber: "",
    name: "",
    category: "FURNITURE",
    purchaseCost: 0,
    condition: "GOOD",
    warrantyExpiresAt: "",
  });

  async function load() {
    const [aRes, pRes] = await Promise.all([fetch("/api/assets"), fetch("/api/properties?limit=50")]);
    if (aRes.ok) setItems((await aRes.json()).items || []);
    if (pRes.ok) {
      const list = (await pRes.json()).items || [];
      setProperties(list);
      if (list[0] && !form.propertyId) setForm((f) => ({ ...f, propertyId: list[0]._id }));
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    const res = await fetch("/api/assets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) setErr(data.error || "Failed to add asset");
    else {
      setMsg("Asset added.");
      setShowForm(false);
      setForm((f) => ({ ...f, name: "", unitNumber: "", purchaseCost: 0 }));
      await load();
    }
  }

  return (
    <DashboardShell title="Property Assets" subtitle="Track furniture, ACs, water pumps, CCTV, appliances, and warranties.">
      <div className="flex justify-end">
        <button onClick={() => setShowForm((s) => !s)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">
          <Plus className="w-4 h-4" /> Add Asset
        </button>
      </div>
      {msg && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{msg}</div>}
      {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}
      {showForm && (
        <form onSubmit={submit} className="rounded-xl border bg-card p-6 grid grid-cols-1 md:grid-cols-3 gap-4 shadow-sm">
          <select required value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background">
            <option value="">Select Property</option>
            {properties.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <input required placeholder="Asset Name (e.g. Water Pump 2HP)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <input placeholder="Unit # (optional)" value={form.unitNumber} onChange={(e) => setForm({ ...form, unitNumber: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background">
            <option value="FURNITURE">Furniture</option>
            <option value="APPLIANCE">Appliance</option>
            <option value="ELECTRICAL">Electrical</option>
            <option value="PLUMBING">Plumbing / Pump</option>
            <option value="CCTV">CCTV / Security</option>
            <option value="OTHER">Other</option>
          </select>
          <select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background">
            <option value="EXCELLENT">Excellent</option>
            <option value="GOOD">Good</option>
            <option value="FAIR">Fair</option>
            <option value="NEEDS_REPAIR">Needs Repair</option>
          </select>
          <input type="number" min={0} placeholder="Purchase Cost (NPR)" value={form.purchaseCost || ""} onChange={(e) => setForm({ ...form, purchaseCost: Number(e.target.value) })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <div className="md:col-span-3">
            <button type="submit" className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">Save Asset</button>
          </div>
        </form>
      )}
      <div className="rounded-xl border bg-card overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">Code</th>
              <th className="p-3">Asset</th>
              <th className="p-3">Property / Unit</th>
              <th className="p-3">Condition</th>
              <th className="p-3">Cost</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No assets recorded yet.</td></tr>
            ) : (
              items.map((a) => (
                <tr key={a._id} className="border-b last:border-0">
                  <td className="p-3 font-mono text-xs">{a.assetCode}</td>
                  <td className="p-3"><p className="font-medium">{a.name}</p><p className="text-xs text-muted-foreground">{a.category}</p></td>
                  <td className="p-3 text-xs">{a.propertyId?.name}{a.unitNumber ? ` • Unit ${a.unitNumber}` : ""}</td>
                  <td className="p-3 text-xs">{a.condition}</td>
                  <td className="p-3 text-xs tabular-nums">{a.purchaseCost ? `NPR ${a.purchaseCost.toLocaleString()}` : "-"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
