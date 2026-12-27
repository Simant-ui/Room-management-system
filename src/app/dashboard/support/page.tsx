"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";

interface Ticket {
  _id: string;
  ticketNumber: string;
  category: string;
  priority: string;
  subject: string;
  description: string;
  status: string;
  adminResponse?: string;
}

export default function SupportPage() {
  const [items, setItems] = useState<Ticket[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    category: "TECHNICAL",
    priority: "MEDIUM",
    subject: "",
    description: "",
  });

  async function load() {
    const res = await fetch("/api/support");
    if (res.ok) setItems((await res.json()).items || []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    const res = await fetch("/api/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Failed to submit ticket");
      return;
    }
    setMsg("Support ticket submitted.");
    setShowForm(false);
    setForm({ category: "TECHNICAL", priority: "MEDIUM", subject: "", description: "" });
    await load();
  }

  return (
    <DashboardShell title="Customer Support" subtitle="Submit and track billing, Fonepay, account, or technical support tickets.">
      <div className="flex justify-end">
        <button onClick={() => setShowForm((s) => !s)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">
          <Plus className="w-4 h-4" /> New Ticket
        </button>
      </div>

      {msg && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{msg}</div>}
      {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      {showForm && (
        <form onSubmit={submit} className="rounded-xl border bg-card p-6 grid grid-cols-1 md:grid-cols-2 gap-4 shadow-sm">
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background">
            <option value="BILLING">Billing</option>
            <option value="PAYMENT">Payment</option>
            <option value="FONEPAY">Fonepay</option>
            <option value="ACCOUNT">Account</option>
            <option value="TECHNICAL">Technical</option>
            <option value="GENERAL">General</option>
          </select>
          <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background">
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>
          <input required placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background md:col-span-2" />
          <textarea required rows={3} placeholder="Describe your issue..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background md:col-span-2" />
          <div className="md:col-span-2">
            <button type="submit" className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">Submit Ticket</button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed bg-card p-8 text-center text-muted-foreground text-sm">No support tickets submitted yet.</div>
        ) : (
          items.map((t) => (
            <div key={t._id} className="rounded-xl border bg-card p-5 shadow-sm space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-xs text-muted-foreground">{t.ticketNumber}</span>
                  <h3 className="font-semibold text-sm">{t.subject}</h3>
                </div>
                <span className="px-2 py-0.5 rounded bg-muted text-xs font-medium">{t.status}</span>
              </div>
              <p className="text-xs text-muted-foreground">{t.description}</p>
              {t.adminResponse && (
                <div className="rounded-lg bg-accent p-3 text-xs text-accent-foreground">
                  <strong>Support Reply:</strong> {t.adminResponse}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </DashboardShell>
  );
}
