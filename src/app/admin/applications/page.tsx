"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { SuperAdminShell } from "@/components/SuperAdminShell";

interface AppItem {
  _id: string;
  applicationNumber: string;
  fullName: string;
  email: string;
  phone: string;
  businessName: string;
  address: string;
  propertyType: string;
  estimatedUnits: number;
  emailVerified: boolean;
  registrationCode?: string;
  status: "PENDING_APPROVAL" | "APPROVED" | "REJECTED";
  rejectionReason?: string;
  createdAt: string;
}

export default function AdminApplicationsPage() {
  const [items, setItems] = useState<AppItem[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function load() {
    const res = await fetch("/api/admin/applications");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items || []);
      setCounts(data.counts || {});
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function approve(app: AppItem) {
    setMsg("");
    setErr("");
    const res = await fetch(`/api/admin/applications/${app._id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "APPROVE", plan: "PRO", trialDays: 30, isLifetime: false }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Approval failed");
      return;
    }
    setMsg(
      `Approved ${app.fullName}! Username: ${data.username}. Approval email sent: ${data.emailSent ? "Yes" : `No (${data.emailError})`}`
    );
    await load();
  }

  async function reject(app: AppItem) {
    const reason = window.prompt("Rejection reason:") || "Incomplete verification details.";
    setMsg("");
    setErr("");
    const res = await fetch(`/api/admin/applications/${app._id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "REJECT", rejectionReason: reason }),
    });
    const data = await res.json();
    if (!res.ok) setErr(data.error || "Rejection failed");
    else {
      setMsg(`Rejected application ${app.applicationNumber}.`);
      await load();
    }
  }

  return (
    <SuperAdminShell
      title="Owner Registration Applications"
      subtitle="Review email-verified owner applications, approve with auto-generated username + temporary password email, or reject with reason."
    >
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground uppercase">Pending</p><p className="text-2xl font-bold text-[#F59E0B]">{counts.PENDING_APPROVAL || 0}</p></div>
        <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground uppercase">Approved</p><p className="text-2xl font-bold text-[#16A34A]">{counts.APPROVED || 0}</p></div>
        <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground uppercase">Rejected</p><p className="text-2xl font-bold text-[#DC2626]">{counts.REJECTED || 0}</p></div>
      </div>

      {msg && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{msg}</div>}
      {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      <div className="rounded-xl border bg-card overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">App #</th>
              <th className="p-3">Applicant</th>
              <th className="p-3">Business / Units</th>
              <th className="p-3">OTP / Code</th>
              <th className="p-3">Status</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No registration applications yet.</td></tr>
            ) : (
              items.map((a) => (
                <tr key={a._id} className="border-b last:border-0">
                  <td className="p-3 font-mono text-xs">{a.applicationNumber}</td>
                  <td className="p-3"><p className="font-medium">{a.fullName}</p><p className="text-xs text-muted-foreground">{a.email} • {a.phone}</p></td>
                  <td className="p-3 text-xs"><p className="font-medium">{a.businessName}</p><p className="text-muted-foreground">{a.address} • ~{a.estimatedUnits} units</p></td>
                  <td className="p-3 text-xs">{a.emailVerified ? "✓ Verified" : "Unverified"}<br /><span className="font-mono text-muted-foreground">{a.registrationCode || "—"}</span></td>
                  <td className="p-3"><span className="px-2 py-0.5 rounded bg-muted text-xs font-medium">{a.status}</span></td>
                  <td className="p-3">
                    {a.status === "PENDING_APPROVAL" ? (
                      <div className="flex gap-2">
                        <button onClick={() => void approve(a)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#16A34A] text-white text-xs font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button onClick={() => void reject(a)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#DC2626] text-white text-xs font-medium">
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">{a.rejectionReason || "Reviewed"}</span>
                    )}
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
