"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/DashboardShell";

interface InvoiceRow {
  _id: string;
  invoiceNumber: string;
  dueDate: string;
  totalAmount: number;
  paidAmount: number;
  status: string;
  tenantId?: { fullName: string; phone: string; unitNumber: string };
  propertyId?: { name: string };
}

export default function CollectionsPage() {
  const [items, setItems] = useState<InvoiceRow[]>([]);

  useEffect(() => {
    fetch("/api/invoices?limit=50")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => {
        const unpaid = (d.items || []).filter((i: InvoiceRow) =>
          ["UNPAID", "PARTIAL", "OVERDUE"].includes(i.status)
        );
        setItems(unpaid);
      })
      .catch(() => {});
  }, []);

  const totalDue = items.reduce((s, i) => s + Math.max(0, i.totalAmount - i.paidAmount), 0);

  return (
    <DashboardShell
      title="Rent Collection Follow-Up Center"
      subtitle="Track unpaid, partial, and overdue invoices with direct tenant payment links."
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <p className="text-xs text-muted-foreground uppercase">Pending Invoices</p>
          <p className="text-3xl font-bold mt-1">{items.length}</p>
        </div>
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <p className="text-xs text-muted-foreground uppercase">Total Outstanding</p>
          <p className="text-3xl font-bold text-[#DC2626] mt-1 tabular-nums">NPR {totalDue.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <p className="text-xs text-muted-foreground uppercase">Overdue Count</p>
          <p className="text-3xl font-bold text-[#F59E0B] mt-1">
            {items.filter((i) => i.status === "OVERDUE").length}
          </p>
        </div>
      </div>

      <div className="rounded-xl border bg-card overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">Tenant / Phone</th>
              <th className="p-3">Property / Unit</th>
              <th className="p-3">Invoice #</th>
              <th className="p-3">Due Amount</th>
              <th className="p-3">Status</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">All invoices are settled! No pending collections.</td></tr>
            ) : (
              items.map((inv) => {
                const due = Math.max(0, inv.totalAmount - inv.paidAmount);
                return (
                  <tr key={inv._id} className="border-b last:border-0">
                    <td className="p-3">
                      <p className="font-medium">{inv.tenantId?.fullName || "-"}</p>
                      <p className="text-xs text-muted-foreground">{inv.tenantId?.phone}</p>
                    </td>
                    <td className="p-3 text-xs">{inv.propertyId?.name} • Unit {inv.tenantId?.unitNumber}</td>
                    <td className="p-3 font-mono text-xs">{inv.invoiceNumber}</td>
                    <td className="p-3 font-bold text-[#DC2626] tabular-nums">NPR {due.toLocaleString()}</td>
                    <td className="p-3"><span className="px-2 py-0.5 rounded bg-muted text-xs font-medium">{inv.status}</span></td>
                    <td className="p-3">
                      <Link href={`/pay/${inv._id}`} className="px-3 py-1 rounded bg-primary text-primary-foreground text-xs font-medium">
                        Pay / Verify
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
