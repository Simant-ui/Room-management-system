"use client";

import { useEffect, useState } from "react";
import { Building2, MapPin, Plus } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";

interface Property {
  _id: string;
  name: string;
  address: string;
  city: string;
  type: string;
  totalUnits: number;
  occupiedUnits: number;
  isListedOnMarketplace: boolean;
  monthlyRentFrom?: number;
}

export default function PropertiesPage() {
  const [items, setItems] = useState<Property[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    name: "",
    address: "",
    city: "Kathmandu",
    type: "APARTMENT",
    totalUnits: 4,
    isListedOnMarketplace: false,
    monthlyRentFrom: 15000,
  });

  async function load() {
    const res = await fetch("/api/properties?limit=50");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items || []);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");
    const res = await fetch("/api/properties", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Failed to add property");
      return;
    }
    setMsg("Property created successfully.");
    setShowForm(false);
    setForm({ name: "", address: "", city: "Kathmandu", type: "APARTMENT", totalUnits: 4, isListedOnMarketplace: false, monthlyRentFrom: 15000 });
    await load();
  }

  return (
    <DashboardShell
      title="Properties"
      subtitle="Manage buildings, apartments, commercial spaces, and marketplace listings."
    >
      <div className="flex justify-end">
        <button
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90"
        >
          <Plus className="w-4 h-4" /> Add Property
        </button>
      </div>

      {msg && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{msg}</div>}
      {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      {showForm && (
        <form onSubmit={handleCreate} className="rounded-xl border bg-card p-6 grid grid-cols-1 md:grid-cols-2 gap-4 shadow-sm">
          <input required placeholder="Property Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <input required placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background">
            <option value="APARTMENT">Apartment</option>
            <option value="HOUSE">House</option>
            <option value="COMMERCIAL">Commercial</option>
            <option value="HOSTEL">Hostel</option>
            <option value="FLAT">Flat</option>
          </select>
          <input type="number" min={1} placeholder="Total Units" value={form.totalUnits} onChange={(e) => setForm({ ...form, totalUnits: Number(e.target.value) })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <input type="number" min={0} placeholder="Starting Rent (NPR)" value={form.monthlyRentFrom} onChange={(e) => setForm({ ...form, monthlyRentFrom: Number(e.target.value) })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <label className="flex items-center gap-2 text-sm md:col-span-2">
            <input type="checkbox" checked={form.isListedOnMarketplace} onChange={(e) => setForm({ ...form, isListedOnMarketplace: e.target.checked })} />
            Publish vacant rooms on RentSathi Marketplace
          </label>
          <div className="md:col-span-2">
            <button type="submit" className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">Save Property</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.length === 0 ? (
          <div className="md:col-span-3 rounded-xl border border-dashed bg-card p-10 text-center text-muted-foreground text-sm">
            No properties added yet. Click <strong>Add Property</strong> to get started.
          </div>
        ) : (
          items.map((p) => {
            const pct = p.totalUnits > 0 ? Math.min(100, Math.round((p.occupiedUnits / p.totalUnits) * 100)) : 0;
            return (
              <div key={p._id} className="rounded-xl border bg-card p-5 shadow-sm space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-base">{p.name}</h3>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5" /> {p.address}, {p.city}
                    </p>
                  </div>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-accent text-accent-foreground">{p.type}</span>
                </div>
                <div className="text-xs flex justify-between text-muted-foreground">
                  <span>{p.occupiedUnits}/{p.totalUnits} Units Occupied</span>
                  <span className="font-semibold text-foreground">{pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <div className="flex items-center justify-between text-xs pt-1 border-t">
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <Building2 className="w-3.5 h-3.5" /> {p.isListedOnMarketplace ? "Marketplace Live" : "Private"}
                  </span>
                  {p.monthlyRentFrom ? <span className="font-semibold tabular-nums">From NPR {p.monthlyRentFrom.toLocaleString()}</span> : null}
                </div>
              </div>
            );
          })
        )}
      </div>
    </DashboardShell>
  );
}
