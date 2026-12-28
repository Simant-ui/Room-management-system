"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/DashboardShell";
import { Sparkles, CheckCircle2, Building2, Users, HelpCircle } from "lucide-react";

interface SubProfile {
  ownerName: string;
  email: string;
  organizationName: string;
  plan: string;
  subscriptionStatus: string;
  trialEndsAt: string | null;
}

export default function OwnerSubscriptionPage() {
  const [profile, setProfile] = useState<SubProfile | null>(null);
  const [counts, setCounts] = useState({ properties: 0, totalUnits: 0, activeTenants: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setProfile(d.profile || null);
          setCounts({
            properties: d.kpis?.properties || 0,
            totalUnits: d.kpis?.totalUnits || 0,
            activeTenants: d.kpis?.activeTenants || 0,
          });
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const trialDaysLeft = profile?.trialEndsAt
    ? Math.max(0, Math.ceil((new Date(profile.trialEndsAt).getTime() - Date.now()) / 86400_000))
    : null;

  return (
    <DashboardShell
      title="Account & Subscription"
      subtitle="View your current plan, access status, and workspace usage."
    >
      {loading ? (
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-10 text-center text-sm text-[#64748B]">
          Loading subscription details...
        </div>
      ) : (
        <div className="space-y-6 max-w-4xl">
          <div className="rounded-2xl bg-gradient-to-br from-[#F0F9F7] via-white to-[#E6F7F4] border border-[#CCFBF1] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0F766E] text-white text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" /> {profile?.plan || "FREE"} PLAN
              </span>
              <h2 className="text-xl font-bold text-[#101828]">{profile?.organizationName || "Your Workspace"}</h2>
              <p className="text-sm text-[#475569]">
                {profile?.ownerName} • {profile?.email}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs font-semibold text-[#64748B] uppercase">Status</p>
              <p className="text-lg font-extrabold text-[#0F766E]">{profile?.subscriptionStatus || "ACTIVE"}</p>
              {trialDaysLeft !== null && (
                <p className="text-xs text-[#475569] mt-0.5">{trialDaysLeft} trial day(s) remaining</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl bg-white border border-[#E2E8F0] p-5">
              <p className="text-xs text-[#64748B] flex items-center gap-1.5"><Building2 className="w-4 h-4 text-[#0F766E]" /> Properties</p>
              <p className="text-2xl font-bold text-[#101828] mt-1">{counts.properties}</p>
            </div>
            <div className="rounded-xl bg-white border border-[#E2E8F0] p-5">
              <p className="text-xs text-[#64748B] flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#0F766E]" /> Total Units</p>
              <p className="text-2xl font-bold text-[#101828] mt-1">{counts.totalUnits}</p>
            </div>
            <div className="rounded-xl bg-white border border-[#E2E8F0] p-5">
              <p className="text-xs text-[#64748B] flex items-center gap-1.5"><Users className="w-4 h-4 text-[#0F766E]" /> Active Tenants</p>
              <p className="text-2xl font-bold text-[#101828] mt-1">{counts.activeTenants}</p>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-3">
            <h3 className="font-bold text-base text-[#101828]">Need to upgrade or extend your plan?</h3>
            <p className="text-sm text-[#475569]">
              Subscription plans, renewals, and trial extensions are managed securely by RentSathi administration. Submit a request and our team will activate it for your organization.
            </p>
            <Link
              href="/dashboard/support"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold"
            >
              <HelpCircle className="w-4 h-4" /> Contact Support for Upgrade
            </Link>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
