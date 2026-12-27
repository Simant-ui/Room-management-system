"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { SuperAdminShell } from "@/components/SuperAdminShell";

interface CodeItem {
  _id: string;
  code: string;
  maxUses: number;
  usedCount: number;
  assignedPlan: string;
  trialDays: number;
  isActive: boolean;
  expiresAt?: string;
}

export default function AdminRegistrationCodesPage() {
  const [items, setItems] = useState<CodeItem[]>([]);
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState({ maxUses: 1, assignedPlan: "PRO", trialDays: 30, expiresInDays: 30 });

  async function load() {
    const res = await fetch("/api/admin/registration-codes");
    if (res.ok) setItems((await res.json()).items || []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/admin/registration-codes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(`Generated code: ${data.code?.code}`);
      await load();
    }
  }

  async function toggle(id: string, isActive: boolean) {
    await fetch("/api/admin/registration-codes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isActive }),
    });
    await load();
  }

  return (
    <SuperAdminShell
      title="Registration Codes"
      subtitle="Generate cryptographically secure owner registration codes (RS-XXXX-XXXX-XXXX) with usage limits and expiry."
    >
      {msg && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800 font-mono">{msg}</div>}

      <form onSubmit={generate} className="rounded-xl border bg-card p-6 grid grid-cols-1 md:grid-cols-5 gap-3 items-end shadow-sm">
        <div>
          <label className="block text-xs font-semibold mb-1">Max Uses</label>
          <input type="number" min={1} value={form.maxUses} onChange={(e) => setForm({ ...form, maxUses: Number(e.target.value) })} className="w-full rounded-lg border px-3 py-2 text-sm bg-background" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Assigned Plan</label>
          <select value={form.assignedPlan} onChange={(e) => setForm({ ...form, assignedPlan: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm bg-background">
            <option value="FREE">FREE</option>
            <option value="STARTER">STARTER</option>
            <option value="PRO">PRO</option>
            <option value="ENTERPRISE">ENTERPRISE</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Trial Days</label>
          <input type="number" min={0} value={form.trialDays} onChange={(e) => setForm({ ...form, trialDays: Number(e.target.value) })} className="w-full rounded-lg border px-3 py-2 text-sm bg-background" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Expires (days)</label>
          <input type="number" min={1} value={form.expiresInDays} onChange={(e) => setForm({ ...form, expiresInDays: Number(e.target.value) })} className="w-full rounded-lg border px-3 py-2 text-sm bg-background" />
        </div>
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">
          <Plus className="w-4 h-4" /> Generate
        </button>
      </form>

      <div className="rounded-xl border bg-card overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">Code</th>
              <th className="p-3">Usage</th>
              <th className="p-3">Plan / Trial</th>
              <th className="p-3">Status</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No registration codes generated yet.</td></tr>
            ) : (
              items.map((c) => (
                <tr key={c._id} className="border-b last:border-0">
                  <td className="p-3 font-mono font-semibold">{c.code}</td>
                  <td className="p-3 text-xs tabular-nums">{c.usedCount} / {c.maxUses}</td>
                  <td className="p-3 text-xs">{c.assignedPlan} ({c.trialDays}d trial)</td>
                  <td className="p-3 text-xs">{c.isActive ? "Active" : "Revoked"}</td>
                  <td className="p-3">
                    <button onClick={() => void toggle(c._id, !c.isActive)} className="px-2.5 py-1 rounded border text-xs hover:bg-muted">
                      {c.isActive ? "Revoke" : "Re-enable"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </SuperAdminShell>
  );
}
