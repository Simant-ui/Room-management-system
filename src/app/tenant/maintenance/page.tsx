"use client";

import { useEffect, useState } from "react";
import { TenantShell } from "@/components/TenantShell";
import { Wrench } from "lucide-react";

interface RentalOpt {
  _id: string;
  unitNumber: string;
  propertyId?: { name: string };
}

interface MaintRow {
  _id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
  propertyId?: { name?: string };
}

export default function TenantMaintenancePage() {
  const [rentals, setRentals] = useState<RentalOpt[]>([]);
  const [items, setItems] = useState<MaintRow[]>([]);
  const [email, setEmail] = useState("");
  const [tenantId, setTenantId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("PLUMBING");
  const [priority, setPriority] = useState("MEDIUM");
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadAll() {
    const r = await fetch("/api/tenant/rentals");
    if (r.ok) {
      const d = await r.json();
      setRentals(d.rentals || []);
      setItems(d.maintenance || []);
      setEmail(d.user?.email || "");
      if (!tenantId && d.rentals?.[0]?._id) setTenantId(d.rentals[0]._id);
    }
  }

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!tenantId) return;
    setSaving(true);
    setMsg("");
    try {
      const res = await fetch("/api/tenant/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId, title, description, category, priority }),
      });
      if (res.ok) {
        setTitle("");
        setDescription("");
        setMsg("Maintenance request sent to your property owner.");
        void loadAll();
      } else {
        const d = await res.json().catch(() => null);
        setMsg(d?.error || "Could not submit request.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <TenantShell
      title="Maintenance Requests"
      subtitle="Report repair issues directly to your property owner and track progress."
      userEmail={email}
    >
      {msg && (
        <div className="rounded-xl bg-[#F0F9F7] border border-[#CCFBF1] px-4 py-3 text-sm text-[#0F766E]">{msg}</div>
      )}

      <form onSubmit={submit} className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
        <h2 className="font-bold text-base flex items-center gap-2"><Wrench className="w-4 h-4 text-[#0F766E]" /> Report a Problem</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select value={tenantId} onChange={(e) => setTenantId(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white">
            {rentals.map((r) => <option key={r._id} value={r._id}>{r.propertyId?.name} • Unit {r.unitNumber}</option>)}
          </select>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white">
            <option value="PLUMBING">Plumbing / Water</option>
            <option value="ELECTRICAL">Electricity</option>
            <option value="APPLIANCE">Appliance</option>
            <option value="STRUCTURAL">Structural</option>
            <option value="CLEANING">Cleaning</option>
            <option value="OTHER">Other</option>
          </select>
          <select value={priority} onChange={(e) => setPriority(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white">
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>
        </div>
        <input required placeholder="Short title (e.g., Bathroom tap leaking)" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
        <textarea required rows={3} placeholder="Describe the issue clearly..." value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
        <button disabled={saving || !tenantId} className="px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold disabled:opacity-60">
          {saving ? "Submitting..." : "Submit Request"}
        </button>
      </form>

      <div className="space-y-3">
        <h2 className="font-bold text-base">Your Requests</h2>
        {items.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-8 text-center text-sm text-[#64748B]">No maintenance requests submitted yet.</div>
        ) : (
          items.map((m) => (
            <div key={m._id} className="rounded-xl bg-white border border-[#E2E8F0] p-4 flex flex-wrap justify-between gap-2">
              <div>
                <p className="font-bold text-sm text-[#101828]">{m.title}</p>
                <p className="text-xs text-[#64748B]">{m.propertyId?.name} • {m.category} • {m.priority}</p>
                <p className="text-xs text-[#475569] mt-1">{m.description}</p>
              </div>
              <span className="h-fit px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#F0F9F7] text-[#0F766E]">{m.status}</span>
            </div>
          ))
        )}
      </div>
    </TenantShell>
  );
}
