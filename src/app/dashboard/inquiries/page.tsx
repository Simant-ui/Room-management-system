"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/DashboardShell";

interface InquiryItem {
  _id: string;
  name: string;
  email: string;
  phone: string;
  moveInDate?: string;
  inquiryType: string;
  message: string;
  status: string;
  createdAt: string;
  propertyId?: { name: string; city: string };
}

export default function OwnerInquiriesPage() {
  const [items, setItems] = useState<InquiryItem[]>([]);

  useEffect(() => {
    fetch("/api/marketplace/inquiries")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => setItems(d.items || []))
      .catch(() => {});
  }, []);

  return (
    <DashboardShell
      title="Marketplace Inquiries & Visit Requests"
      subtitle="Customer inquiries and property visit bookings submitted from your published listings."
    >
      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed bg-card p-10 text-center text-sm text-muted-foreground">
            No inquiries yet. Publish a property from <strong>Properties</strong> to receive inquiries.
          </div>
        ) : (
          items.map((inq) => (
            <div key={inq._id} className="rounded-xl border bg-card p-5 shadow-sm space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-accent text-accent-foreground mr-2">
                    {inq.inquiryType}
                  </span>
                  <span className="font-semibold text-sm">{inq.name}</span>
                  <span className="text-xs text-muted-foreground ml-2">{inq.phone} • {inq.email}</span>
                </div>
                <span className="text-xs text-muted-foreground">{inq.propertyId?.name} ({inq.propertyId?.city})</span>
              </div>
              <p className="text-sm text-muted-foreground">{inq.message}</p>
              {inq.moveInDate && (
                <p className="text-xs text-muted-foreground">Preferred Move-in: {inq.moveInDate}</p>
              )}
            </div>
          ))
        )}
      </div>
    </DashboardShell>
  );
}
