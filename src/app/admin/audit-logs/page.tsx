"use client";

import { useEffect, useState } from "react";
import { SuperAdminShell } from "@/components/SuperAdminShell";

interface AuditItem {
  _id: string;
  actorEmail?: string;
  action: string;
  resource: string;
  resourceId?: string;
  ipAddress?: string;
  createdAt: string;
}

export default function AdminAuditLogsPage() {
  const [items, setItems] = useState<AuditItem[]>([]);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    const q = filter ? `?action=${encodeURIComponent(filter)}` : "";
    fetch(`/api/admin/audit-logs${q}`)
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => setItems(d.items || []))
      .catch(() => {});
  }, [filter]);

  return (
    <SuperAdminShell
      title="Tamper-Resistant Audit Logs"
      subtitle="Read-only record of logins, user actions, payment verifications, Fonepay updates, and admin changes."
    >
      <input
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Filter by action (e.g. LOGIN, FONEPAY, PAYMENT)..."
        className="rounded-lg border bg-card px-3 py-2 text-sm w-full max-w-md"
      />

      <div className="rounded-xl border bg-card overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">Timestamp</th>
              <th className="p-3">Actor</th>
              <th className="p-3">Action</th>
              <th className="p-3">Resource</th>
              <th className="p-3">IP</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No matching audit records.</td></tr>
            ) : (
              items.map((a) => (
                <tr key={a._id} className="border-b last:border-0">
                  <td className="p-3 text-xs font-mono whitespace-nowrap">{new Date(a.createdAt).toLocaleString()}</td>
                  <td className="p-3 text-xs">{a.actorEmail || "system"}</td>
                  <td className="p-3 font-mono text-xs font-semibold">{a.action}</td>
                  <td className="p-3 text-xs">{a.resource}</td>
                  <td className="p-3 text-xs font-mono">{a.ipAddress || "-"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </SuperAdminShell>
  );
}
