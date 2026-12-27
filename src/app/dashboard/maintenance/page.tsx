"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";

interface MaintenanceItem {
  _id: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  estimatedCost?: number;
  propertyId?: { name: string };
  tenantId?: { fullName: string; unitNumber: string };
}

interface Property {
  _id: string;
  name: string;
}

export default function MaintenancePage() {
  const [items, setItems] = useState<MaintenanceItem[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    propertyId: "",
    title: "",
    description: "",
    priority: "MEDIUM",
    estimatedCost: 0,
  });

  async function load() {
    const [mRes, pRes] = await Promise.all([
      fetch("/api/maintenance"),
      fetch("/api/properties?limit=50"),
    ]);
    if (mRes.ok) setItems((await mRes.json()).items || []);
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

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    const res = await fetch("/api/maintenance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Failed to create request");
      return;
    }
    setMsg("Maintenance request created.");
    setShowForm(false);
    setForm((f) => ({ ...f, title: "", description: "", estimatedCost: 0 }));
    await load();
  }

  async function updateStatus(id: string, status: string) {
    const res = await fetch(`/api/maintenance/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setMsg(`Ticket marked ${status}.`);
      await load();
    } else setErr("Failed to update status.");
  }

  return (
    <DashboardShell title="Maintenance & Tasks" subtitle="Track repair tickets, priorities, and estimated costs.">
      <div className="flex justify-end">
        <button onClick={() => setShowForm((s) => !s)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">
          <Plus className="w-4 h-4" /> New Request
        </button>
      </div>

      {msg && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{msg}</div>}
      {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      {showForm && (
        <form onSubmit={handleCreate} className="rounded-xl border bg-card p-6 grid grid-cols-1 md:grid-cols-2 gap-4 shadow-sm">
          <select required value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background">
            <option value="">Select Property</option>
            {properties.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background">
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>
          <input required placeholder="Issue Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background md:col-span-2" />
          <textarea required rows={3} placeholder="Describe the issue..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background md:col-span-2" />
          <input type="number" min={0} placeholder="Estimated Cost (NPR)" value={form.estimatedCost || ""} onChange={(e) => setForm({ ...form, estimatedCost: Number(e.target.value) })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <div className="md:col-span-2">
            <button type="submit" className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">Submit Ticket</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.length === 0 ? (
          <div className="md:col-span-3 rounded-xl border border-dashed bg-card p-10 text-center text-muted-foreground text-sm">
            No maintenance requests open.
          </div>
        ) : (
          items.map((m) => (
            <div key={m._id} className="rounded-xl border bg-card p-5 shadow-sm space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-sm">{m.title}</h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-muted">{m.priority}</span>
              </div>
              <p className="text-xs text-muted-foreground">{m.description}</p>
              <div className="flex items-center justify-between text-xs pt-2 border-t text-muted-foreground">
                <span>{m.propertyId?.name}</span>
                <select
                  value={m.status}
                  onChange={(e) => void updateStatus(m._id, e.target.value)}
                  className="rounded border bg-background px-2 py-0.5 text-[11px] font-medium text-foreground"
                >
                  <option value="OPEN">OPEN</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="RESOLVED">RESOLVED</option>
                  <option value="CLOSED">CLOSED</option>
                </select>
              </div>
            </div>
          ))
        )}
      </div>
    </DashboardShell>
  );
}
