"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/DashboardShell";
import { QrCode, Lock, Sparkles, Layers, ArrowRight } from "lucide-react";

export default function OwnerSettingsPage() {
  const [mode, setMode] = useState<"simple" | "advanced">("advanced");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const m = localStorage.getItem("rentsathi_workspace_mode");
      if (m === "simple" || m === "advanced") setMode(m);
    } catch {}
  }, []);

  function updateMode(next: "simple" | "advanced") {
    setMode(next);
    try {
      localStorage.setItem("rentsathi_workspace_mode", next);
    } catch {}
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <DashboardShell
      title="Workspace Settings"
      subtitle="Configure your display mode, payment methods, security, and subscription."
    >
      <div className="max-w-4xl space-y-6">
        {saved && (
          <div className="rounded-xl bg-[#F0F9F7] border border-[#CCFBF1] px-4 py-3 text-sm text-[#0F766E] font-medium">
            Preference saved! Refresh or navigate to see the updated sidebar.
          </div>
        )}

        {/* Workspace Display Mode */}
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#0F766E]" />
            <h2 className="text-base font-bold text-[#101828]">Workspace Display Mode</h2>
          </div>
          <p className="text-sm text-[#64748B]">
            Switch between a focused landlord view and the full professional property management workspace.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => updateMode("simple")}
              className={`rounded-xl border-2 p-4 text-left transition-colors ${
                mode === "simple" ? "border-[#0F766E] bg-[#F0F9F7]" : "border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]"
              }`}
            >
              <p className="font-bold text-[#101828]">Simple Mode</p>
              <p className="text-xs text-[#64748B] mt-1">
                Shows essential modules: Dashboard, Properties, Rooms, Tenants, Invoices, Payments, Expenses, and Marketplace.
              </p>
            </button>
            <button
              type="button"
              onClick={() => updateMode("advanced")}
              className={`rounded-xl border-2 p-4 text-left transition-colors ${
                mode === "advanced" ? "border-[#0F766E] bg-[#F0F9F7]" : "border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]"
              }`}
            >
              <p className="font-bold text-[#101828]">Advanced Mode</p>
              <p className="text-xs text-[#64748B] mt-1">
                Includes full accounting, general ledger, staff & managers, vendors, and property assets.
              </p>
            </button>
          </div>
        </div>

        {/* Settings Shortcuts */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link href="/dashboard/settings/payment-gateways/fonepay" className="rounded-2xl bg-white border border-[#E2E8F0] hover:border-[#0F766E]/50 p-5 space-y-2 block">
            <QrCode className="w-6 h-6 text-[#0F766E]" />
            <h3 className="font-bold text-[#101828]">Fonepay QR Gateway</h3>
            <p className="text-xs text-[#64748B]">Configure your own bank QR or merchant credentials.</p>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E]">Manage <ArrowRight className="w-3.5 h-3.5" /></span>
          </Link>
          <Link href="/change-password" className="rounded-2xl bg-white border border-[#E2E8F0] hover:border-[#0F766E]/50 p-5 space-y-2 block">
            <Lock className="w-6 h-6 text-[#0F766E]" />
            <h3 className="font-bold text-[#101828]">Password & Security</h3>
            <p className="text-xs text-[#64748B]">Update your account password securely.</p>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E]">Update <ArrowRight className="w-3.5 h-3.5" /></span>
          </Link>
          <Link href="/dashboard/subscription" className="rounded-2xl bg-white border border-[#E2E8F0] hover:border-[#0F766E]/50 p-5 space-y-2 block">
            <Sparkles className="w-6 h-6 text-[#0F766E]" />
            <h3 className="font-bold text-[#101828]">Subscription & Plan</h3>
            <p className="text-xs text-[#64748B]">Check your active plan, trial days, and usage.</p>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E]">View Plan <ArrowRight className="w-3.5 h-3.5" /></span>
          </Link>
        </div>
      </div>
    </DashboardShell>
  );
}
