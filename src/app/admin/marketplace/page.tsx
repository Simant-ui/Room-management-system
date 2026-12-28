"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SuperAdminShell } from "@/components/SuperAdminShell";
import {
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Star,
  Ban,
  RotateCcw,
  Settings,
  Building2,
  ExternalLink,
  AlertTriangle,
} from "lucide-react";

interface AdminListing {
  _id: string;
  slug: string;
  title: string;
  category: string;
  monthlyRent: number;
  district: string;
  localArea?: string;
  listingStatus: string;
  verificationStatus: string;
  isFeatured: boolean;
  featuredRequested?: boolean;
  rejectionReason?: string;
  viewsCount: number;
  inquiriesCount: number;
  organizationId?: { name?: string };
  ownerId?: { name?: string; email?: string };
  imageKeys?: string[];
  coverImageKey?: string;
}

interface MktSettings {
  marketplaceEnabled: boolean;
  newListingsEnabled: boolean;
  requireApproval: boolean;
  autoApproveVerifiedOwners: boolean;
  maxListingsPerOwner: number;
  maxImagesPerListing: number;
  listingValidityDays: number;
  allowInquiries: boolean;
  allowVisits: boolean;
  allowApplications: boolean;
  featuredEnabled: boolean;
  featuredPricePerWeekNpr: number;
  showPublicContact: boolean;
}

const TABS = [
  "ALL",
  "PENDING_APPROVAL",
  "PUBLISHED",
  "CORRECTION_REQUIRED",
  "REJECTED",
  "SUSPENDED",
  "UNPUBLISHED",
  "DRAFT",
];

function fmtNpr(v: number) {
  return `NPR ${Number(v || 0).toLocaleString("en-IN")}`;
}

export default function AdminMarketplacePage() {
  const [view, setView] = useState<"LISTINGS" | "SETTINGS">("LISTINGS");
  const [statusTab, setStatusTab] = useState("ALL");
  const [items, setItems] = useState<AdminListing[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [metrics, setMetrics] = useState({ inquiriesTotal: 0, visitsTotal: 0, applicationsTotal: 0, openReports: 0 });
  const [settings, setSettings] = useState<MktSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const [q, setQ] = useState("");

  async function loadListings() {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/marketplace/listings?status=${statusTab}&q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const d = await res.json();
        setItems(d.items || []);
        setCounts(d.counts || {});
        setMetrics(d.metrics || { inquiriesTotal: 0, visitsTotal: 0, applicationsTotal: 0, openReports: 0 });
      }
    } finally {
      setLoading(false);
    }
  }

  async function loadSettings() {
    const res = await fetch("/api/admin/marketplace/settings");
    if (res.ok) {
      const d = await res.json();
      setSettings(d.settings);
    }
  }

  useEffect(() => {
    void loadListings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusTab]);

  useEffect(() => {
    void loadSettings();
  }, []);

  async function moderate(id: string, action: string, needsReason = false) {
    let note = "";
    if (needsReason) {
      const input = window.prompt(`Enter reason for ${action.toLowerCase().replace(/_/g, " ")}:`);
      if (!input || !input.trim()) return;
      note = input.trim();
    }
    const res = await fetch(`/api/admin/marketplace/listings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, note }),
    });
    const d = await res.json().catch(() => null);
    if (res.ok) {
      setToast(`Action ${action} applied successfully.`);
      void loadListings();
    } else {
      setToast(d?.error || "Failed to update listing.");
    }
  }

  async function saveSettings() {
    if (!settings) return;
    const res = await fetch("/api/admin/marketplace/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      setToast("Marketplace settings saved.");
    } else {
      setToast("Could not save settings.");
    }
  }

  return (
    <SuperAdminShell
      title="Marketplace Control Panel"
      subtitle="Approve, verify, feature, suspend, and configure all multi-owner rental listings."
    >
      <div className="space-y-6">
        {toast && (
          <div className="rounded-xl bg-[#F0F9F7] border border-[#CCFBF1] px-4 py-3 text-sm text-[#0F766E] flex items-center justify-between">
            <span>{toast}</span>
            <button onClick={() => setToast("")} className="text-xs font-semibold underline">Dismiss</button>
          </div>
        )}

        {/* Top Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <button
              onClick={() => setView("LISTINGS")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border ${
                view === "LISTINGS" ? "bg-[#0F766E] text-white border-[#0F766E]" : "bg-white text-[#475569] border-[#E2E8F0]"
              }`}
            >
              <Building2 className="w-4 h-4" /> All Listings ({counts.TOTAL || 0})
            </button>
            <button
              onClick={() => setView("SETTINGS")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border ${
                view === "SETTINGS" ? "bg-[#0F766E] text-white border-[#0F766E]" : "bg-white text-[#475569] border-[#E2E8F0]"
              }`}
            >
              <Settings className="w-4 h-4" /> Marketplace Settings
            </button>
          </div>
          <Link
            href="/marketplace"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm font-medium text-[#334155]"
          >
            Open Public Marketplace <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Analytics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="rounded-xl bg-white border border-[#E2E8F0] p-4">
            <p className="text-xs text-[#64748B]">Published</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">{counts.PUBLISHED || 0}</p>
          </div>
          <div className="rounded-xl bg-white border border-[#E2E8F0] p-4">
            <p className="text-xs text-[#64748B]">Pending Approval</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">{counts.PENDING_APPROVAL || 0}</p>
          </div>
          <div className="rounded-xl bg-white border border-[#E2E8F0] p-4">
            <p className="text-xs text-[#64748B]">Customer Inquiries</p>
            <p className="text-2xl font-bold text-[#101828] mt-1">{metrics.inquiriesTotal}</p>
          </div>
          <div className="rounded-xl bg-white border border-[#E2E8F0] p-4">
            <p className="text-xs text-[#64748B]">Visits / Apps</p>
            <p className="text-2xl font-bold text-[#0F766E] mt-1">{metrics.visitsTotal} / {metrics.applicationsTotal}</p>
          </div>
          <div className="rounded-xl bg-white border border-[#E2E8F0] p-4">
            <p className="text-xs text-[#64748B] flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5 text-red-500" /> Open Reports</p>
            <p className="text-2xl font-bold text-red-600 mt-1">{metrics.openReports}</p>
          </div>
        </div>

        {view === "LISTINGS" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {TABS.map((t) => (
                  <button
                    key={t}
                    onClick={() => setStatusTab(t)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                      statusTab === t
                        ? "bg-[#F0F9F7] text-[#0F766E] border-[#0F766E]"
                        : "bg-white text-[#64748B] border-[#E2E8F0]"
                    }`}
                  >
                    {t.replace(/_/g, " ")} {counts[t] ? `(${counts[t]})` : ""}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void loadListings();
                }}
                className="flex gap-2"
              >
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search title, area..."
                  className="rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-sm bg-white"
                />
                <button className="px-3.5 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold">Search</button>
              </form>
            </div>

            {loading ? (
              <div className="rounded-xl bg-white border border-[#E2E8F0] p-10 text-center text-sm text-[#64748B]">
                Loading marketplace listings...
              </div>
            ) : items.length === 0 ? (
              <div className="rounded-xl bg-white border border-[#E2E8F0] p-10 text-center text-sm text-[#64748B]">
                No listings found for this filter.
              </div>
            ) : (
              <div className="space-y-3">
                {items.map((item) => {
                  const cover = item.coverImageKey || item.imageKeys?.[0];
                  return (
                    <div key={item._id} className="rounded-xl bg-white border border-[#E2E8F0] p-4 flex flex-col lg:flex-row gap-4 items-start">
                      <div className="w-full lg:w-36 h-24 rounded-lg bg-[#F0F9F7] overflow-hidden shrink-0 flex items-center justify-center border border-[#E2E8F0]">
                        {cover ? (
                          <img src={`/api/files/public/${cover.replace(/^public\//, "")}`} alt={item.title} className="w-full h-full object-cover" />
                        ) : (
                          <Building2 className="w-7 h-7 text-[#0F766E]/40" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-[#101828]">{item.title}</h3>
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">
                            {item.listingStatus.replace(/_/g, " ")}
                          </span>
                          {item.verificationStatus === "VERIFIED" && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#CCFBF1] text-[#0F766E]">Verified</span>
                          )}
                          {item.isFeatured && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">Featured</span>
                          )}
                        </div>
                        <p className="text-xs text-[#64748B]">
                          Owner: <span className="font-medium text-[#334155]">{item.organizationId?.name || item.ownerId?.name || "Unknown"}</span> • {item.district}{item.localArea ? ` (${item.localArea})` : ""} • <span className="font-semibold text-[#0F766E]">{fmtNpr(item.monthlyRent)}</span>
                        </p>
                        {item.rejectionReason && (
                          <p className="text-xs text-red-600">Reason: {item.rejectionReason}</p>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2 shrink-0">
                        {["PENDING_APPROVAL", "CORRECTION_REQUIRED", "REJECTED", "DRAFT"].includes(item.listingStatus) && (
                          <button
                            onClick={() => moderate(item._id, "APPROVE_AND_PUBLISH")}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Publish
                          </button>
                        )}
                        {item.listingStatus !== "REJECTED" && (
                          <button
                            onClick={() => moderate(item._id, "REJECT", true)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-semibold"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                        )}
                        <button
                          onClick={() => moderate(item._id, "VERIFY")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#0F766E] text-[#0F766E] text-xs font-semibold"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" /> {item.verificationStatus === "VERIFIED" ? "Unverify" : "Verify"}
                        </button>
                        <button
                          onClick={() => moderate(item._id, "FEATURE")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold"
                        >
                          <Star className="w-3.5 h-3.5" /> {item.isFeatured ? "Unfeature" : "Feature"}
                        </button>
                        {item.listingStatus === "PUBLISHED" ? (
                          <button
                            onClick={() => moderate(item._id, "SUSPEND", true)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold"
                          >
                            <Ban className="w-3.5 h-3.5" /> Suspend
                          </button>
                        ) : item.listingStatus === "SUSPENDED" ? (
                          <button
                            onClick={() => moderate(item._id, "RESTORE")}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold"
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> Restore
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {view === "SETTINGS" && settings && (
          <div className="max-w-2xl rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-5">
            <h2 className="text-base font-bold text-[#101828]">Global Marketplace Settings</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {(
                [
                  ["marketplaceEnabled", "Enable Public Marketplace"],
                  ["newListingsEnabled", "Allow New Owner Listings"],
                  ["requireApproval", "Require Admin Approval"],
                  ["autoApproveVerifiedOwners", "Auto-Approve Verified Owners"],
                  ["allowInquiries", "Allow Customer Inquiries"],
                  ["allowVisits", "Allow Visit Bookings"],
                  ["allowApplications", "Allow Rental Applications"],
                  ["featuredEnabled", "Enable Featured Listings"],
                  ["showPublicContact", "Show Public Owner Phone"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2.5 p-2.5 rounded-lg border border-[#E2E8F0] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(settings[key])}
                    onChange={(e) => setSettings({ ...settings, [key]: e.target.checked })}
                  />
                  <span className="text-[#334155] font-medium">{label}</span>
                </label>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">Max Listings / Owner</label>
                <input
                  type="number"
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                  value={settings.maxListingsPerOwner}
                  onChange={(e) => setSettings({ ...settings, maxListingsPerOwner: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">Max Images / Listing</label>
                <input
                  type="number"
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                  value={settings.maxImagesPerListing}
                  onChange={(e) => setSettings({ ...settings, maxImagesPerListing: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">Validity (Days)</label>
                <input
                  type="number"
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                  value={settings.listingValidityDays}
                  onChange={(e) => setSettings({ ...settings, listingValidityDays: Number(e.target.value) })}
                />
              </div>
            </div>
            <button
              onClick={saveSettings}
              className="px-6 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold"
            >
              Save Marketplace Settings
            </button>
          </div>
        )}
      </div>
    </SuperAdminShell>
  );
}
