"use client";

import { useEffect, useState } from "react";
import { TenantShell } from "@/components/TenantShell";
import { Home, MapPin } from "lucide-react";

interface Rental {
  _id: string;
  unitNumber: string;
  monthlyRent: number;
  securityDeposit: number;
  status: string;
  leaseStart?: string;
  propertyId?: { name: string; address: string; city: string };
  organizationId?: { name: string };
}

const fmt = (n: number) => `NPR ${Number(n || 0).toLocaleString("en-NP", { maximumFractionDigits: 0 })}`;

export default function TenantRentalsPage() {
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/tenant/rentals")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setRentals(d.rentals || []);
          setEmail(d.user?.email || "");
        }
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <TenantShell
      title="My Rentals"
      subtitle="All properties and units linked to your tenant account."
      userEmail={email}
    >
      {loading ? (
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-10 text-center text-sm text-[#64748B]">Loading rentals...</div>
      ) : rentals.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-12 text-center space-y-2">
          <Home className="w-8 h-8 text-[#0F766E] mx-auto" />
          <p className="font-bold">No active rentals yet</p>
          <p className="text-sm text-[#64748B]">Ask your property owner to link {email} to your rental profile.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rentals.map((r) => (
            <div key={r._id} className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#CCFBF1] text-[#0F766E]">{r.status}</span>
                  <h2 className="text-lg font-bold text-[#101828] mt-1.5">{r.propertyId?.name} — Unit {r.unitNumber}</h2>
                  <p className="text-xs text-[#64748B] flex items-center gap-1 mt-0.5"><MapPin className="w-3.5 h-3.5 text-[#0F766E]" /> {r.propertyId?.address}, {r.propertyId?.city}</p>
                </div>
              </div>
              <p className="text-xs text-[#475569]">Owner / Business: <strong>{r.organizationId?.name || "—"}</strong></p>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#E2E8F0]">
                <div><p className="text-[11px] text-[#64748B]">Monthly Rent</p><p className="text-base font-bold text-[#0F766E] tabular-nums">{fmt(r.monthlyRent)}</p></div>
                <div><p className="text-[11px] text-[#64748B]">Security Deposit</p><p className="text-base font-bold text-[#101828] tabular-nums">{fmt(r.securityDeposit)}</p></div>
              </div>
            </div>
          ))}
        </div>
      )}
    </TenantShell>
  );
}
