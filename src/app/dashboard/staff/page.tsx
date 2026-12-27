"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";

interface Assignment {
  _id: string;
  role: string;
  permissions: string[];
  status: string;
  userId?: { name: string; email: string; phone?: string };
  propertyId?: { name: string; city: string };
}

interface Property {
  _id: string;
  name: string;
}

export default function StaffPage() {
  const [items, setItems] = useState<Assignment[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    propertyId: "",
    role: "MANAGER",
    permissions: ["VIEW", "CREATE", "EDIT"],
  });

  async function load() {
    const [sRes, pRes] = await Promise.all([
      fetch("/api/staff"),
      fetch("/api/properties?limit=50"),
    ]);
    if (sRes.ok) setItems((await sRes.json()).items || []);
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

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    const res = await fetch("/api/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Failed to assign staff");
      return;
    }
    setMsg("Staff member assigned to property with scoped permissions.");
    setShowForm(false);
    setForm((f) => ({ ...f, name: "", email: "", phone: "", password: "" }));
    await load();
  }

  return (
    <DashboardShell
      title="Managers, Co-Owners & Staff"
      subtitle="Assign property-specific managers, accountants, collection officers, and maintenance staff."
    >
      <div className="flex justify-end">
        <button onClick={() => setShowForm((s) => !s)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">
          <Plus className="w-4 h-4" /> Assign Staff
        </button>
      </div>

      {msg && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{msg}</div>}
      {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      {showForm && (
        <form onSubmit={handleAssign} className="rounded-xl border bg-card p-6 grid grid-cols-1 md:grid-cols-2 gap-4 shadow-sm">
          <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <input required type="password" minLength={8} placeholder="Temporary Password (min 8 chars)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <select required value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background">
            <option value="">Select Property</option>
            {properties.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background">
            <option value="CO_OWNER">Co-Owner</option>
            <option value="MANAGER">Property Manager</option>
            <option value="ACCOUNTANT">Accountant</option>
            <option value="COLLECTION_OFFICER">Collection Officer</option>
            <option value="MAINTENANCE_STAFF">Maintenance Staff</option>
            <option value="RECEPTIONIST">Receptionist</option>
          </select>
          <div className="md:col-span-2">
            <button type="submit" className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">Assign to Property</button>
          </div>
        </form>
      )}

      <div className="rounded-xl border bg-card overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">Member</th>
              <th className="p-3">Assigned Property</th>
              <th className="p-3">Role</th>
              <th className="p-3">Permissions</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No staff assigned yet.</td></tr>
            ) : (
              items.map((a) => (
                <tr key={a._id} className="border-b last:border-0">
                  <td className="p-3">
                    <p className="font-medium">{a.userId?.name}</p>
                    <p className="text-xs text-muted-foreground">{a.userId?.email}</p>
                  </td>
                  <td className="p-3">{a.propertyId?.name} ({a.propertyId?.city})</td>
                  <td className="p-3 text-xs font-semibold">{a.role}</td>
                  <td className="p-3 text-xs">{a.permissions.join(", ")}</td>
                  <td className="p-3"><span className="px-2 py-0.5 rounded bg-accent text-accent-foreground text-xs">{a.status}</span></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
