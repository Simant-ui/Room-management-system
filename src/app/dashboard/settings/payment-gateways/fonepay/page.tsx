"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, Trash2 } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";

interface GatewayConfig {
  _id: string;
  label: string;
  mode: "STATIC_QR" | "DYNAMIC_QR";
  environment: "SANDBOX" | "PRODUCTION";
  enabled: boolean;
  isDefault: boolean;
  merchantName: string;
  merchantCodeMasked?: string;
  bankName?: string;
  accountHolderName?: string;
  qrImageUrl?: string;
  hasDynamicCredentials?: boolean;
}

interface PropertyItem {
  _id: string;
  name: string;
}

export default function FonepaySettingsPage() {
  const [configs, setConfigs] = useState<GatewayConfig[]>([]);
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({
    label: "Primary Fonepay",
    mode: "STATIC_QR" as "STATIC_QR" | "DYNAMIC_QR",
    environment: "PRODUCTION" as "SANDBOX" | "PRODUCTION",
    enabled: true,
    isDefault: true,
    merchantName: "",
    bankName: "",
    accountHolderName: "",
    accountReference: "",
    paymentInstructions: "Scan the QR using your mobile banking app and enter your invoice number in remarks.",
    qrImageUrl: "",
    qrImageAssetId: "",
    merchantCode: "",
    username: "",
    password: "",
    apiKey: "",
  });

  async function loadAll() {
    const [cfgRes, propRes] = await Promise.all([
      fetch("/api/settings/payment-gateways/fonepay"),
      fetch("/api/properties?limit=50"),
    ]);
    if (cfgRes.ok) {
      const data = await cfgRes.json();
      setConfigs(data.configs || []);
    }
    if (propRes.ok) {
      const data = await propRes.json();
      setProperties(data.items || []);
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  async function handleQrUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErr("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("category", "public/property-images");
      const res = await fetch("/api/files/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "QR upload failed");
        return;
      }
      setForm((f) => ({ ...f, qrImageUrl: data.url, qrImageAssetId: data.asset?._id || "" }));
      setMsg("QR image uploaded successfully.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");
    const res = await fetch("/api/settings/payment-gateways/fonepay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Failed to save configuration");
      return;
    }
    setMsg("Fonepay configuration saved securely (credentials encrypted at rest).");
    setForm((f) => ({ ...f, username: "", password: "", apiKey: "" }));
    await loadAll();
  }

  async function removeConfig(id: string) {
    const res = await fetch(`/api/settings/payment-gateways/fonepay/${id}`, { method: "DELETE" });
    if (res.ok) {
      setMsg("Configuration removed.");
      await loadAll();
    }
  }

  async function assignProperty(propertyId: string, gatewayConfigId: string) {
    const res = await fetch("/api/settings/payment-gateways/fonepay/assign-property", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ propertyId, gatewayConfigId }),
    });
    if (res.ok) setMsg("Property payment account assigned.");
    else setErr("Failed to assign property account.");
  }

  return (
    <DashboardShell
      title="Fonepay Payment Gateway Settings"
      subtitle="Payments settle directly into your bank account. RentSathi never holds tenant rent."
    >

      {msg && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{msg}</div>}
      {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      <form onSubmit={handleSubmit} className="rounded-xl border bg-card p-6 space-y-4">
        <h2 className="font-semibold text-lg">Add / Configure Fonepay Account</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            required
            placeholder="Configuration Label (e.g. Baneshwor Building Bank)"
            value={form.label}
            onChange={(e) => setForm({ ...form, label: e.target.value })}
            className="rounded-lg border px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Merchant Name (shown to tenants)"
            value={form.merchantName}
            onChange={(e) => setForm({ ...form, merchantName: e.target.value })}
            className="rounded-lg border px-3 py-2 text-sm"
          />
          <select
            value={form.mode}
            onChange={(e) => setForm({ ...form, mode: e.target.value as "STATIC_QR" | "DYNAMIC_QR" })}
            className="rounded-lg border px-3 py-2 text-sm bg-card"
          >
            <option value="STATIC_QR">Static QR Mode (Upload your existing QR)</option>
            <option value="DYNAMIC_QR">Dynamic QR API Mode (Merchant API required)</option>
          </select>
          <select
            value={form.environment}
            onChange={(e) => setForm({ ...form, environment: e.target.value as "SANDBOX" | "PRODUCTION" })}
            className="rounded-lg border px-3 py-2 text-sm bg-card"
          >
            <option value="PRODUCTION">Production</option>
            <option value="SANDBOX">Sandbox</option>
          </select>
          <input
            placeholder="Registered Bank Name"
            value={form.bankName}
            onChange={(e) => setForm({ ...form, bankName: e.target.value })}
            className="rounded-lg border px-3 py-2 text-sm"
          />
          <input
            placeholder="Bank Account Holder Name"
            value={form.accountHolderName}
            onChange={(e) => setForm({ ...form, accountHolderName: e.target.value })}
            className="rounded-lg border px-3 py-2 text-sm"
          />
        </div>

        <textarea
          rows={2}
          placeholder="Payment instructions shown to tenant"
          value={form.paymentInstructions}
          onChange={(e) => setForm({ ...form, paymentInstructions: e.target.value })}
          className="w-full rounded-lg border px-3 py-2 text-sm"
        />

        {form.mode === "STATIC_QR" ? (
          <div className="rounded-lg border border-dashed p-4 space-y-2">
            <label className="block text-sm font-medium">Upload Fonepay Static QR Image (PNG/JPG/WebP)</label>
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleQrUpload} className="text-sm" />
            {uploading && <p className="text-xs text-muted-foreground">Uploading...</p>}
            {form.qrImageUrl && (
              <p className="text-xs text-green-700 font-mono">Uploaded: {form.qrImageUrl}</p>
            )}
          </div>
        ) : (
          <div className="rounded-lg border bg-muted/40 p-4 space-y-3">
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-primary" /> Credentials are encrypted with AES-256-GCM before storage and never returned to browsers.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                placeholder="Merchant Code"
                value={form.merchantCode}
                onChange={(e) => setForm({ ...form, merchantCode: e.target.value })}
                className="rounded-lg border px-3 py-2 text-sm bg-card"
              />
              <input
                placeholder="API Username"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="rounded-lg border px-3 py-2 text-sm bg-card"
              />
              <input
                type="password"
                placeholder="API Password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="rounded-lg border px-3 py-2 text-sm bg-card"
              />
              <input
                type="password"
                placeholder="Merchant Secret / API Key (HMAC-SHA512)"
                value={form.apiKey}
                onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                className="rounded-lg border px-3 py-2 text-sm bg-card"
              />
            </div>
          </div>
        )}

        <div className="flex items-center gap-6 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} />
            Enabled
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} />
            Set as Organization Default
          </label>
        </div>

        <button type="submit" className="px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90">
          Save Fonepay Configuration
        </button>
      </form>

      <section className="rounded-xl border bg-card p-6 space-y-4">
        <h2 className="font-semibold text-lg">Configured Merchant Accounts ({configs.length})</h2>
        {configs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No Fonepay accounts configured yet.</p>
        ) : (
          <div className="space-y-3">
            {configs.map((c) => (
              <div key={c._id} className="rounded-lg border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    {c.label}{" "}
                    {c.isDefault && <span className="ml-2 text-xs px-2 py-0.5 rounded bg-accent text-accent-foreground">Default</span>}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {c.merchantName} • {c.mode} • {c.bankName || "Bank not specified"}
                    {c.merchantCodeMasked ? ` • Code: ${c.merchantCodeMasked}` : ""}
                  </p>
                </div>
                <button onClick={() => void removeConfig(c._id)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-sm text-red-600 hover:bg-red-50">
                  <Trash2 className="w-4 h-4" /> Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {properties.length > 0 && configs.length > 0 && (
        <section className="rounded-xl border bg-card p-6 space-y-3">
          <h2 className="font-semibold text-lg">Property-Specific Account Assignment</h2>
          {properties.map((p) => (
            <div key={p._id} className="flex items-center justify-between gap-4 border-b last:border-0 pb-3 last:pb-0">
              <span className="text-sm font-medium">{p.name}</span>
              <select
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) void assignProperty(p._id, e.target.value);
                }}
                className="rounded-lg border px-3 py-1.5 text-sm bg-card"
              >
                <option value="">Use Organization Default</option>
                {configs.map((c) => (
                  <option key={c._id} value={c._id}>{c.label} ({c.mode})</option>
                ))}
              </select>
            </div>
          ))}
        </section>
      )}
    </DashboardShell>
  );
}
