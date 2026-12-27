"use client";

import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { SuperAdminShell } from "@/components/SuperAdminShell";

interface OwnerConfig {
  _id: string;
  organization?: { name: string; slug: string };
  label: string;
  mode: string;
  environment: string;
  enabled: boolean;
  merchantName: string;
  merchantCodeMasked?: string;
  bankName?: string;
  hasDynamicCredentials?: boolean;
}

interface PlatformConfig {
  enabled: boolean;
  mode: string;
  merchantName: string;
  merchantCodeMasked?: string;
  bankName?: string;
  hasDynamicCredentials?: boolean;
}

export default function AdminFonepayPage() {
  const [ownerConfigs, setOwnerConfigs] = useState<OwnerConfig[]>([]);
  const [platformConfig, setPlatformConfig] = useState<PlatformConfig | null>(null);

  useEffect(() => {
    fetch("/api/admin/fonepay")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setOwnerConfigs(d.ownerConfigs || []);
          setPlatformConfig(d.platformConfig || null);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <SuperAdminShell
      title="Central Fonepay Oversight"
      subtitle="Owner merchant secrets are encrypted and never displayed here. Rental payments settle directly to owners."
    >
      <div className="rounded-xl border bg-card p-5 space-y-2 shadow-sm">
        <div className="flex items-center gap-2 font-semibold text-base">
          <ShieldCheck className="w-5 h-5 text-primary" /> Platform Subscription Merchant (RentSathi)
        </div>
        {platformConfig ? (
          <p className="text-sm text-muted-foreground">
            {platformConfig.merchantName} • {platformConfig.mode} • Enabled: {platformConfig.enabled ? "Yes" : "No"} • Code: {platformConfig.merchantCodeMasked || "-"}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Not configured yet. Configure via <code>POST /api/admin/payment-gateways</code>.
          </p>
        )}
      </div>

      <div className="rounded-xl border bg-card overflow-x-auto shadow-sm">
        <div className="p-4 border-b font-semibold text-base">Owner Fonepay Configurations ({ownerConfigs.length})</div>
        <table className="w-full text-sm text-left">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">Organization</th>
              <th className="p-3">Label / Merchant</th>
              <th className="p-3">Mode</th>
              <th className="p-3">Masked Code</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {ownerConfigs.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No owner Fonepay configurations yet.</td></tr>
            ) : (
              ownerConfigs.map((c) => (
                <tr key={c._id} className="border-b last:border-0">
                  <td className="p-3 font-medium">{c.organization?.name || "-"}</td>
                  <td className="p-3">
                    <p className="font-medium">{c.label}</p>
                    <p className="text-xs text-muted-foreground">{c.merchantName} • {c.bankName || "-"}</p>
                  </td>
                  <td className="p-3 text-xs">{c.mode} ({c.environment})</td>
                  <td className="p-3 font-mono text-xs">{c.merchantCodeMasked || "Static QR"}</td>
                  <td className="p-3 text-xs">{c.enabled ? "Enabled" : "Disabled"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </SuperAdminShell>
  );
}
