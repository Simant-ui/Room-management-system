"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";

interface Unit {
  _id: string;
  unitNumber: string;
  floorNumber: number;
  buildingName: string;
  type: string;
  monthlyRent: number;
  occupancyStatus: string;
  propertyId?: { name: string };
  currentTenantId?: { fullName: string };
}

interface Property {
  _id: string;
  name: string;
}

const STATUS_STYLE: Record<string, string> = {
  OCCUPIED: "border-l-[#0F766E] bg-card",
  VACANT: "border-l-[#16A34A] bg-card",
  RESERVED: "border-l-[#F59E0B] bg-card",
  UNDER_MAINTENANCE: "border-l-[#DC2626] bg-card",
  INACTIVE: "border-l-slate-400 bg-muted/40",
};

export default function UnitsPage() {
  const [units, setUnits] = useState<Unit[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    propertyId: "",
    buildingName: "Main Building",
    floorNumber: 1,
    unitNumber: "",
    type: "ROOM",
    monthlyRent: 12000,
    occupancyStatus: "VACANT",
  });

  async function load() {
    const [uRes, pRes] = await Promise.all([
      fetch("/api/units"),
      fetch("/api/properties?limit=50"),
    ]);
    if (uRes.ok) setUnits((await uRes.json()).items || []);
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
    const res = await fetch("/api/units", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Failed to add unit");
      return;
    }
    setMsg("Rental unit added.");
    setShowForm(false);
    setForm((f) => ({ ...f, unitNumber: "" }));
    await load();
  }

  return (
    <DashboardShell
      title="Visual Rooms & Floors"
      subtitle="Color-coded floor and unit occupancy view across your properties."
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#0F766E]" /> Occupied</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" /> Vacant</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" /> Reserved</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" /> Maintenance</span>
        </div>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold"
        >
          <Plus className="w-4 h-4" /> Add Room / Unit
        </button>
      </div>

      {msg && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{msg}</div>}
      {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      {showForm && (
        <form onSubmit={handleCreate} className="rounded-xl border bg-card p-6 grid grid-cols-1 md:grid-cols-3 gap-4 shadow-sm">
          <select required value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background">
            <option value="">Select Property</option>
            {properties.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <input required placeholder="Unit / Room # (e.g. 101)" value={form.unitNumber} onChange={(e) => setForm({ ...form, unitNumber: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <input type="number" placeholder="Floor #" value={form.floorNumber} onChange={(e) => setForm({ ...form, floorNumber: Number(e.target.value) })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background">
            <option value="ROOM">Room</option>
            <option value="FLAT">Flat</option>
            <option value="APARTMENT">Apartment</option>
            <option value="SHOP">Shop</option>
            <option value="OFFICE">Office</option>
          </select>
          <input type="number" min={0} placeholder="Monthly Rent (NPR)" value={form.monthlyRent} onChange={(e) => setForm({ ...form, monthlyRent: Number(e.target.value) })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <select value={form.occupancyStatus} onChange={(e) => setForm({ ...form, occupancyStatus: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background">
            <option value="VACANT">Vacant</option>
            <option value="OCCUPIED">Occupied</option>
            <option value="RESERVED">Reserved</option>
            <option value="UNDER_MAINTENANCE">Under Maintenance</option>
          </select>
          <div className="md:col-span-3">
            <button type="submit" className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">Save Unit</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {units.length === 0 ? (
          <div className="sm:col-span-2 lg:col-span-4 rounded-xl border border-dashed bg-card p-10 text-center text-muted-foreground text-sm">
            No units added yet. Create a property first, then add rooms/flats here.
          </div>
        ) : (
          units.map((u) => (
            <div key={u._id} className={`rounded-xl border border-l-4 p-4 shadow-sm space-y-2 ${STATUS_STYLE[u.occupancyStatus] || "bg-card"}`}>
              <div className="flex items-center justify-between">
                <span className="font-bold text-base">Unit {u.unitNumber}</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-muted">{u.occupancyStatus}</span>
              </div>
              <p className="text-xs text-muted-foreground">{u.propertyId?.name} • Floor {u.floorNumber}</p>
              <p className="text-sm font-semibold tabular-nums text-primary">NPR {u.monthlyRent.toLocaleString()}/mo</p>
              <p className="text-xs text-muted-foreground">{u.currentTenantId?.fullName || "No tenant assigned"}</p>
            </div>
          ))
        )}
      </div>
    </DashboardShell>
  );
}
