"use client";

import { useEffect, useState } from "react";
import { TenantShell } from "@/components/TenantShell";
import { ShieldCheck } from "lucide-react";

interface AgreementRow {
  _id: string;
  agreementNumber?: string;
  monthlyRent?: number;
  securityDeposit?: number;
  startDate?: string;
  endDate?: string;
  status?: string;
  propertyId?: { name?: string };
}

const fmt = (n: number) => `NPR ${Number(n || 0).toLocaleString("en-NP", { maximumFractionDigits: 0 })}`;

export default function TenantAgreementsPage() {
  const [agreements, setAgreements] = useState<AgreementRow[]>([]);
  const [totalDeposits, setTotalDeposits] = useState(0);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/tenant/rentals")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setAgreements(d.agreements || []);
          setTotalDeposits(d.summary?.totalDeposits || 0);
          setEmail(d.user?.email || "");
        }
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <TenantShell
      title="Agreements & Security Deposit"
      subtitle="Review your rental agreements and refundable security deposit balance."
      userEmail={email}
    >
      <div className="rounded-2xl bg-[#F0F9F7] border border-[#CCFBF1] p-6 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-[#0F766E] uppercase">Total Refundable Deposit Held</p>
          <p className="text-3xl font-extrabold text-[#101828] tabular-nums mt-1">{fmt(totalDeposits)}</p>
        </div>
        <ShieldCheck className="w-10 h-10 text-[#0F766E]" />
      </div>

      {loading ? (
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-10 text-center text-sm text-[#64748B]">Loading agreements...</div>
      ) : agreements.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-10 text-center text-sm text-[#64748B]">
          No formal rental agreements uploaded yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {agreements.map((a) => (
            <div key={a._id} className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-2">
              <div className="flex justify-between items-center">
                <p className="font-mono text-xs font-semibold text-[#0F766E]">{a.agreementNumber || "Agreement"}</p>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#F0F9F7] text-[#0F766E]">{a.status || "ACTIVE"}</span>
              </div>
              <p className="font-bold text-[#101828]">{a.propertyId?.name || "Rental Property"}</p>
              <p className="text-xs text-[#64748B]">
                Rent: {fmt(a.monthlyRent || 0)} • Deposit: {fmt(a.securityDeposit || 0)}
              </p>
              {a.startDate && (
                <p className="text-xs text-[#64748B]">
                  {new Date(a.startDate).toLocaleDateString("en-GB")} → {a.endDate ? new Date(a.endDate).toLocaleDateString("en-GB") : "Ongoing"}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </TenantShell>
  );
}
