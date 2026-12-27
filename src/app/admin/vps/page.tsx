"use client";

import { useEffect, useState } from "react";
import { Database, Activity, Server } from "lucide-react";
import { SuperAdminShell } from "@/components/SuperAdminShell";

interface SysData {
  status: string;
  timezone: string;
  services: { mongodb: { ok: boolean; latencyMs: number }; redis: { ok: boolean; latencyMs: number } };
  system: {
    platform: string;
    arch: string;
    cpus: number;
    loadAvg: number[];
    uptimeSeconds: number;
    totalMemoryMb: number;
    usedMemoryMb: number;
    memoryUsagePercent: number;
  };
  metrics: { organizations: number; users: number; properties: number; invoices: number };
}

export default function AdminVpsPage() {
  const [data, setData] = useState<SysData | null>(null);

  useEffect(() => {
    fetch("/api/admin/system")
      .then((r) => (r.ok ? r.json() : null))
      .then(setData)
      .catch(() => {});
  }, []);

  return (
    <SuperAdminShell
      title="VPS & Database Monitoring"
      subtitle="Live infrastructure telemetry (restricted to authenticated Super Admins — no shell or Docker socket exposed)."
    >
      {!data ? (
        <div className="p-8 text-center text-muted-foreground text-sm">Loading server telemetry...</div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="flex items-center gap-2 font-semibold mb-2"><Database className="w-5 h-5 text-primary" /> MongoDB</div>
              <p className="text-xl font-bold">{data.services.mongodb.ok ? "Connected" : "Offline"}</p>
              <p className="text-xs text-muted-foreground">Latency: {data.services.mongodb.latencyMs}ms</p>
            </div>
            <div className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="flex items-center gap-2 font-semibold mb-2"><Activity className="w-5 h-5 text-primary" /> Redis</div>
              <p className="text-xl font-bold">{data.services.redis.ok ? "Connected" : "Offline"}</p>
              <p className="text-xs text-muted-foreground">Latency: {data.services.redis.latencyMs}ms</p>
            </div>
            <div className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="flex items-center gap-2 font-semibold mb-2"><Server className="w-5 h-5 text-primary" /> RAM Usage</div>
              <p className="text-xl font-bold">{data.system.memoryUsagePercent}%</p>
              <p className="text-xs text-muted-foreground">{data.system.usedMemoryMb} MB / {data.system.totalMemoryMb} MB</p>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-6 shadow-sm space-y-2 text-sm">
            <h2 className="font-semibold text-base mb-2">Host Details</h2>
            <p><strong>Platform:</strong> {data.system.platform} ({data.system.arch})</p>
            <p><strong>CPU Cores:</strong> {data.system.cpus}</p>
            <p><strong>Uptime:</strong> {Math.round(data.system.uptimeSeconds / 60)} minutes</p>
            <p><strong>Timezone:</strong> {data.timezone}</p>
            <p><strong>Overall Status:</strong> {data.status.toUpperCase()}</p>
          </div>
        </div>
      )}
    </SuperAdminShell>
  );
}
