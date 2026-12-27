"use client";

import { useEffect, useState } from "react";
import { SuperAdminShell } from "@/components/SuperAdminShell";

interface Ticket {
  _id: string;
  ticketNumber: string;
  creatorEmail: string;
  category: string;
  priority: string;
  subject: string;
  description: string;
  status: string;
  adminResponse?: string;
}

export default function AdminSupportPage() {
  const [items, setItems] = useState<Ticket[]>([]);
  const [msg, setMsg] = useState("");

  async function load() {
    const res = await fetch("/api/support");
    if (res.ok) setItems((await res.json()).items || []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function respond(id: string, status: string) {
    const reply = window.prompt("Enter reply message (optional):") || undefined;
    const res = await fetch(`/api/admin/support/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, adminResponse: reply }),
    });
    if (res.ok) {
      setMsg("Ticket updated.");
      await load();
    }
  }

  return (
    <SuperAdminShell
      title="Customer Support Center"
      subtitle="Review, respond to, and resolve tickets from owners, managers, staff, and tenants."
    >
      {msg && <div className="rounded-lg border bg-accent text-accent-foreground px-4 py-2.5 text-sm">{msg}</div>}
      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">No support tickets submitted yet.</div>
        ) : (
          items.map((t) => (
            <div key={t._id} className="rounded-xl border bg-card p-5 shadow-sm space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-xs text-muted-foreground">{t.ticketNumber} • {t.creatorEmail} • {t.category}</span>
                  <h3 className="font-semibold text-sm">{t.subject}</h3>
                </div>
                <span className="px-2 py-0.5 rounded bg-muted text-xs font-medium">{t.status}</span>
              </div>
              <p className="text-xs text-muted-foreground">{t.description}</p>
              {t.adminResponse && (
                <div className="rounded-lg bg-accent p-3 text-xs text-accent-foreground">
                  <strong>Admin Reply:</strong> {t.adminResponse}
                </div>
              )}
              <div className="flex gap-2 pt-2">
                <button onClick={() => void respond(t._id, "IN_PROGRESS")} className="px-3 py-1 rounded border text-xs hover:bg-muted">Mark In Progress</button>
                <button onClick={() => void respond(t._id, "RESOLVED")} className="px-3 py-1 rounded bg-[#16A34A] text-white text-xs">Resolve</button>
                <button onClick={() => void respond(t._id, "CLOSED")} className="px-3 py-1 rounded border text-xs hover:bg-muted">Close</button>
              </div>
            </div>
          ))
        )}
      </div>
    </SuperAdminShell>
  );
}
