"use client";

import { useEffect, useState } from "react";
import { SuperAdminShell } from "@/components/SuperAdminShell";

interface AdminProperty {
  _id: string;
  name: string;
  address: string;
  city: string;
  type: string;
  totalUnits: number;
  occupiedUnits: number;
  isListedOnMarketplace: boolean;
  organizationId?: { name: string; subscriptionStatus: string };
}

export default function AdminPropertiesPage() {
  const [items, setItems] = useState<AdminProperty[]>([]);

  useEffect(() => {
    fetch("/api/admin/properties")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => setItems(d.items || []))
      .catch(() => {});
  }, []);

  return (
    <SuperAdminShell
      title="Central Property Administration"
      subtitle="Platform-wide oversight of all registered properties and occupancy across organizations."
    >
      <div className="rounded-xl border bg-card overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">Property</th>
              <th className="p-3">Organization</th>
              <th className="p-3">Type</th>
              <th className="p-3">Occupancy</th>
              <th className="p-3">Marketplace</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No properties registered yet.</td></tr>
            ) : (
              items.map((p) => (
                <tr key={p._id} className="border-b last:border-0">
                  <td className="p-3">
                    <p className="font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.address}, {p.city}</p>
                  </td>
                  <td className="p-3 text-xs">{p.organizationId?.name || "-"}</td>
                  <td className="p-3 text-xs">{p.type}</td>
                  <td className="p-3 text-xs tabular-nums">{p.occupiedUnits} / {p.totalUnits}</td>
                  <td className="p-3 text-xs">{p.isListedOnMarketplace ? "Published" : "Private"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </SuperAdminShell>
  );
}
