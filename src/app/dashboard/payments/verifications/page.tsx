"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";

interface VerificationItem {
  _id: string;
  amount: number;
  transactionReference: string;
  method: string;
  status: "PENDING_VERIFICATION" | "APPROVED" | "REJECTED";
  screenshotAssetId?: string;
  rejectionReason?: string;
  createdAt: string;
  tenantId?: { fullName: string; unitNumber: string };
  propertyId?: { name: string };
  invoiceId?: { invoiceNumber: string; billingMonth: string };
}

export default function PaymentVerificationsPage() {
  const [items, setItems] = useState<VerificationItem[]>([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function load() {
    const res = await fetch("/api/payments/verifications");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items || []);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function review(id: string, action: "APPROVE" | "REJECT") {
    setMsg("");
    setErr("");
    const rejectionReason =
      action === "REJECT" ? window.prompt("Enter rejection reason:") || "Not found in bank statement" : undefined;

    const res = await fetch(`/api/payments/verifications/${id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, rejectionReason }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Action failed");
      return;
    }
    setMsg(`Payment verification ${action === "APPROVE" ? "approved & posted to ledger" : "rejected"}.`);
    await load();
  }

  return (
    <DashboardShell
      title="Payment Verification Dashboard"
      subtitle="Verify actual bank statement entries before approving Static QR rent payments."
    >

      {msg && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{msg}</div>}
      {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      <div className="rounded-xl border bg-card overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b bg-muted/50">
            <tr>
              <th className="p-3">Tenant / Property</th>
              <th className="p-3">Invoice</th>
              <th className="p-3">Amount</th>
              <th className="p-3">Reference</th>
              <th className="p-3">Proof</th>
              <th className="p-3">Status</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-muted-foreground">No payment verification requests yet.</td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item._id} className="border-b last:border-0">
                  <td className="p-3">
                    <p className="font-medium">{item.tenantId?.fullName || "-"}</p>
                    <p className="text-xs text-muted-foreground">{item.propertyId?.name} • Unit {item.tenantId?.unitNumber}</p>
                  </td>
                  <td className="p-3 font-mono text-xs">{item.invoiceId?.invoiceNumber || "-"}</td>
                  <td className="p-3 font-semibold">NPR {item.amount.toFixed(2)}</td>
                  <td className="p-3 font-mono text-xs">{item.transactionReference}</td>
                  <td className="p-3">
                    {item.screenshotAssetId ? (
                      <a
                        href={`/api/files/private/${item.screenshotAssetId}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary hover:underline text-xs"
                      >
                        View Screenshot
                      </a>
                    ) : (
                      <span className="text-xs text-muted-foreground">None</span>
                    )}
                  </td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-muted">{item.status}</span>
                  </td>
                  <td className="p-3">
                    {item.status === "PENDING_VERIFICATION" ? (
                      <div className="flex gap-2">
                        <button
                          onClick={() => void review(item._id, "APPROVE")}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-green-600 text-white text-xs font-medium"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          onClick={() => void review(item._id, "REJECT")}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-600 text-white text-xs font-medium"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">{item.rejectionReason || "Reviewed"}</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
