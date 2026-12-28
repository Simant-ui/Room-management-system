"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { TenantShell } from "@/components/TenantShell";
import { Lock, ArrowRight, UserCheck } from "lucide-react";

export default function TenantSettingsPage() {
  const [user, setUser] = useState<{ name: string; email: string; role: string } | null>(null);

  useEffect(() => {
    fetch("/api/tenant/rentals")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.user && setUser(d.user))
      .catch(() => {});
  }, []);

  return (
    <TenantShell
      title="Profile & Settings"
      subtitle="View your account details and manage your security."
      userEmail={user?.email}
    >
      <div className="max-w-3xl space-y-5">
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-3">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-xl bg-[#F0F9F7] text-[#0F766E] flex items-center justify-center">
              <UserCheck className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-bold text-lg text-[#101828]">{user?.name || "Tenant"}</h2>
              <p className="text-sm text-[#64748B]">{user?.email || ""}</p>
            </div>
          </div>
          <p className="text-xs text-[#64748B] pt-2 border-t border-[#E2E8F0]">
            Your rental unit, monthly rent, and agreements are managed by your property owner. If anything looks incorrect, please contact your landlord.
          </p>
        </div>

        <Link
          href="/change-password"
          className="rounded-2xl bg-white border border-[#E2E8F0] hover:border-[#0F766E]/50 p-5 flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5 text-[#0F766E]" />
            <div>
              <p className="font-bold text-sm text-[#101828]">Change Password</p>
              <p className="text-xs text-[#64748B]">Keep your tenant account secure.</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#0F766E]" />
        </Link>
      </div>
    </TenantShell>
  );
}
