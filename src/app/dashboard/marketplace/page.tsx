"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/DashboardShell";
import {
  Plus,
  Eye,
  Send,
  Archive,
  ExternalLink,
  MessageSquare,
  Calendar,
  FileCheck2,
  Building2,
  CheckCircle2,
  Clock,
  AlertCircle,
} from "lucide-react";

interface OwnerListing {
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
  rejectionReason?: string;
  viewsCount: number;
  inquiriesCount: number;
  visitsCount: number;
  applicationsCount: number;
  imageKeys: string[];
  coverImageKey?: string;
  propertyId?: { name?: string };
  unitId?: { unitNumber?: string; floorNumber?: number };
}

interface InquiryRow {
  _id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: string;
  createdAt: string;
  listingId?: { title?: string; slug?: string };
  propertyId?: { name?: string };
}

interface VisitRow {
  _id: string;
  visitorName: string;
  email: string;
  phone: string;
  preferredDate: string;
  preferredTime: string;
  notes: string;
  status: string;
  listingId?: { title?: string };
}

interface AppRow {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  moveInDate: string;
  rentalMonths: number;
  occupants: number;
  notes: string;
  status: string;
  listingId?: { title?: string; monthlyRent?: number };
}

const STATUS_BADGE: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  PENDING_APPROVAL: "bg-amber-50 text-amber-700 border border-amber-200",
  CORRECTION_REQUIRED: "bg-orange-50 text-orange-700 border border-orange-200",
  APPROVED: "bg-blue-50 text-blue-700 border border-blue-200",
  PUBLISHED: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  REJECTED: "bg-red-50 text-red-700 border border-red-200",
  UNPUBLISHED: "bg-slate-100 text-slate-600",
  SUSPENDED: "bg-red-100 text-red-800",
  RENTED: "bg-teal-50 text-teal-700 border border-teal-200",
  ARCHIVED: "bg-slate-100 text-slate-500",
};

const TABS = [
  "ALL",
  "DRAFT",
  "PENDING_APPROVAL",
  "PUBLISHED",
  "CORRECTION_REQUIRED",
  "REJECTED",
  "UNPUBLISHED",
];

function fmtNpr(v: number) {
  return `NPR ${Number(v || 0).toLocaleString("en-IN")}`;
}

export default function OwnerMarketplacePage() {
  const [section, setSection] = useState<"LISTINGS" | "INQUIRIES" | "VISITS" | "APPLICATIONS">("LISTINGS");
  const [statusTab, setStatusTab] = useState("ALL");
  const [listings, setListings] = useState<OwnerListing[]>([]);
  const [stats, setStats] = useState<Record<string, number>>({});
  const [inquiries, setInquiries] = useState<InquiryRow[]>([]);
  const [visits, setVisits] = useState<VisitRow[]>([]);
  const [applications, setApplications] = useState<AppRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  async function loadAll() {
    setLoading(true);
    try {
      const [lr, ir] = await Promise.all([
        fetch(`/api/owner/marketplace/listings?status=${statusTab}`),
        fetch("/api/owner/marketplace/interactions"),
      ]);
      if (lr.ok) {
        const ld = await lr.json();
        setListings(ld.items || []);
        setStats(ld.stats || {});
      }
      if (ir.ok) {
        const id = await ir.json();
        setInquiries(id.inquiries || []);
        setVisits(id.visits || []);
        setApplications(id.applications || []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusTab]);

  async function doListingAction(id: string, action: string) {
    const res = await fetch(`/api/owner/marketplace/listings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      setToast(`Listing updated (${action.toLowerCase()}).`);
      void loadAll();
    } else {
      const d = await res.json().catch(() => null);
      setToast(d?.error || "Could not update listing.");
    }
  }

  async function doInteractionAction(kind: "INQUIRY" | "VISIT" | "APPLICATION", id: string, status: string) {
    const res = await fetch("/api/owner/marketplace/interactions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, id, status }),
    });
    if (res.ok) {
      setToast(`${kind} marked as ${status}.`);
      void loadAll();
    }
  }

  return (
    <DashboardShell
      title="Marketplace Management"
      subtitle="Publish available rental units and manage customer inquiries, visits, and applications."
    >
      <div className="space-y-6">
        {toast && (
          <div className="rounded-xl bg-[#F0F9F7] border border-[#CCFBF1] px-4 py-3 text-sm text-[#0F766E] flex items-center justify-between">
            <span>{toast}</span>
            <button onClick={() => setToast("")} className="text-xs font-semibold underline">Dismiss</button>
          </div>
        )}

        {/* Header Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: "LISTINGS", label: `My Listings (${stats.TOTAL || 0})`, icon: Building2 },
                { key: "INQUIRIES", label: `Inquiries (${inquiries.length})`, icon: MessageSquare },
                { key: "VISITS", label: `Visit Requests (${visits.length})`, icon: Calendar },
                { key: "APPLICATIONS", label: `Applications (${applications.length})`, icon: FileCheck2 },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                onClick={() => setSection(t.key)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                  section === t.key
                    ? "bg-[#0F766E] text-white border-[#0F766E]"
                    : "bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F8FAFC]"
                }`}
              >
                <t.icon className="w-4 h-4" />
                {t.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/marketplace"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm font-medium text-[#334155] hover:bg-[#F8FAFC]"
            >
              View Public Site <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/dashboard/marketplace/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold transition-colors"
            >
              <Plus className="w-4 h-4" /> Add New Listing
            </Link>
          </div>
        </div>

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-white border border-[#E2E8F0] p-4">
            <p className="text-xs text-[#64748B] flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5" /> Total Listings</p>
            <p className="text-2xl font-bold text-[#101828] mt-1">{stats.TOTAL || 0}</p>
          </div>
          <div className="rounded-xl bg-white border border-[#E2E8F0] p-4">
            <p className="text-xs text-[#64748B] flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Published</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">{stats.PUBLISHED || 0}</p>
          </div>
          <div className="rounded-xl bg-white border border-[#E2E8F0] p-4">
            <p className="text-xs text-[#64748B] flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-amber-600" /> Pending Approval</p>
            <p className="text-2xl font-bold text-amber-700 mt-1">{stats.PENDING_APPROVAL || 0}</p>
          </div>
          <div className="rounded-xl bg-white border border-[#E2E8F0] p-4">
            <p className="text-xs text-[#64748B] flex items-center gap-1.5"><AlertCircle className="w-3.5 h-3.5 text-red-600" /> Rejected / Needs Fix</p>
            <p className="text-2xl font-bold text-red-600 mt-1">
              {(stats.REJECTED || 0) + (stats.CORRECTION_REQUIRED || 0)}
            </p>
          </div>
        </div>

        {/* Listings Section */}
        {section === "LISTINGS" && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {TABS.map((t) => (
                <button
                  key={t}
                  onClick={() => setStatusTab(t)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    statusTab === t
                      ? "bg-[#F0F9F7] text-[#0F766E] border-[#0F766E]"
                      : "bg-white text-[#64748B] border-[#E2E8F0] hover:bg-[#F8FAFC]"
                  }`}
                >
                  {t.replace(/_/g, " ")}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="rounded-xl bg-white border border-[#E2E8F0] p-10 text-center text-sm text-[#64748B]">
                Loading your listings...
              </div>
            ) : listings.length === 0 ? (
              <div className="rounded-xl bg-white border border-[#E2E8F0] p-12 text-center space-y-3">
                <p className="text-base font-semibold text-[#101828]">No listings in this category yet</p>
                <p className="text-sm text-[#64748B]">Create your first rental listing to reach prospective tenants across Nepal.</p>
                <Link
                  href="/dashboard/marketplace/new"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F766E] text-white text-sm font-semibold"
                >
                  <Plus className="w-4 h-4" /> Add New Listing
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {listings.map((item) => {
                  const cover = item.coverImageKey || item.imageKeys?.[0];
                  return (
                    <div
                      key={item._id}
                      className="rounded-xl bg-white border border-[#E2E8F0] p-4 flex flex-col md:flex-row gap-4 items-start"
                    >
                      <div className="w-full md:w-44 h-28 rounded-lg bg-[#F0F9F7] overflow-hidden shrink-0 flex items-center justify-center border border-[#E2E8F0]">
                        {cover ? (
                          <img
                            src={`/api/files/public/${cover.replace(/^public\//, "")}`}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Building2 className="w-8 h-8 text-[#0F766E]/40" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-[#101828] truncate">{item.title}</h3>
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_BADGE[item.listingStatus] || "bg-slate-100"}`}>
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
                          {item.category.replace(/_/g, " ")} • {item.localArea ? `${item.localArea}, ` : ""}{item.district}
                          {item.unitId?.unitNumber ? ` • Unit ${item.unitId.unitNumber}` : ""}
                        </p>
                        <p className="text-sm font-bold text-[#0F766E] tabular-nums">{fmtNpr(item.monthlyRent)} / month</p>
                        {item.rejectionReason && (
                          <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
                            Admin Note: {item.rejectionReason}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-4 pt-1 text-xs text-[#64748B]">
                          <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> {item.viewsCount || 0} views</span>
                          <span>{item.inquiriesCount || 0} inquiries</span>
                          <span>{item.visitsCount || 0} visits</span>
                          <span>{item.applicationsCount || 0} applications</span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 shrink-0">
                        {item.listingStatus === "PUBLISHED" && (
                          <Link
                            href={`/marketplace/${item.slug}`}
                            target="_blank"
                            className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC]"
                          >
                            View Live
                          </Link>
                        )}
                        {["DRAFT", "CORRECTION_REQUIRED", "REJECTED"].includes(item.listingStatus) && (
                          <button
                            onClick={() => doListingAction(item._id, "SUBMIT")}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#115E59]"
                          >
                            <Send className="w-3 h-3" /> Submit
                          </button>
                        )}
                        {item.listingStatus === "PUBLISHED" && (
                          <button
                            onClick={() => doListingAction(item._id, "UNPUBLISH")}
                            className="px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold"
                          >
                            Unpublish
                          </button>
                        )}
                        {["APPROVED", "UNPUBLISHED"].includes(item.listingStatus) && (
                          <button
                            onClick={() => doListingAction(item._id, "PUBLISH")}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                          >
                            Publish
                          </button>
                        )}
                        {item.listingStatus !== "ARCHIVED" && (
                          <button
                            onClick={() => doListingAction(item._id, "ARCHIVE")}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs text-[#64748B] hover:text-red-600"
                          >
                            <Archive className="w-3 h-3" /> Archive
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Inquiries Section */}
        {section === "INQUIRIES" && (
          <div className="rounded-xl bg-white border border-[#E2E8F0] overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] text-[#475569] text-xs uppercase border-b border-[#E2E8F0]">
                <tr>
                  <th className="text-left p-3">Customer</th>
                  <th className="text-left p-3">Listing</th>
                  <th className="text-left p-3">Message</th>
                  <th className="text-left p-3">Status</th>
                  <th className="text-left p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {inquiries.length === 0 ? (
                  <tr><td colSpan={5} className="p-8 text-center text-[#64748B]">No customer inquiries yet.</td></tr>
                ) : (
                  inquiries.map((inq) => (
                    <tr key={inq._id}>
                      <td className="p-3">
                        <p className="font-semibold text-[#101828]">{inq.name}</p>
                        <p className="text-xs text-[#64748B]">{inq.phone} • {inq.email}</p>
                      </td>
                      <td className="p-3 text-xs">{inq.listingId?.title || inq.propertyId?.name || "-"}</td>
                      <td className="p-3 text-xs max-w-xs">{inq.message}</td>
                      <td className="p-3"><span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F0F9F7] text-[#0F766E]">{inq.status}</span></td>
                      <td className="p-3 space-x-2">
                        <button onClick={() => doInteractionAction("INQUIRY", inq._id, "CONTACTED")} className="text-xs font-semibold text-[#0F766E] hover:underline">Mark Contacted</button>
                        <button onClick={() => doInteractionAction("INQUIRY", inq._id, "CLOSED")} className="text-xs text-[#64748B] hover:underline">Close</button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Visit Requests Section */}
        {section === "VISITS" && (
          <div className="rounded-xl bg-white border border-[#E2E8F0] overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] text-[#475569] text-xs uppercase border-b border-[#E2E8F0]">
                <tr>
                  <th className="text-left p-3">Visitor</th>
                  <th className="text-left p-3">Listing</th>
                  <th className="text-left p-3">Preferred Slot</th>
                  <th className="text-left p-3">Status</th>
                  <th className="text-left p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {visits.length === 0 ? (
                  <tr><td colSpan={5} className="p-8 text-center text-[#64748B]">No visit requests yet.</td></tr>
                ) : (
                  visits.map((v) => (
                    <tr key={v._id}>
                      <td className="p-3">
                        <p className="font-semibold text-[#101828]">{v.visitorName}</p>
                        <p className="text-xs text-[#64748B]">{v.phone} • {v.email}</p>
                      </td>
                      <td className="p-3 text-xs">{v.listingId?.title || "-"}</td>
                      <td className="p-3 text-xs">{v.preferredDate} at {v.preferredTime}</td>
                      <td className="p-3"><span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700">{v.status}</span></td>
                      <td className="p-3 space-x-2">
                        <button onClick={() => doInteractionAction("VISIT", v._id, "APPROVED")} className="text-xs font-semibold text-emerald-700 hover:underline">Approve</button>
                        <button onClick={() => doInteractionAction("VISIT", v._id, "COMPLETED")} className="text-xs font-semibold text-[#0F766E] hover:underline">Complete</button>
                        <button onClick={() => doInteractionAction("VISIT", v._id, "REJECTED")} className="text-xs text-red-600 hover:underline">Reject</button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Rental Applications Section */}
        {section === "APPLICATIONS" && (
          <div className="rounded-xl bg-white border border-[#E2E8F0] overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] text-[#475569] text-xs uppercase border-b border-[#E2E8F0]">
                <tr>
                  <th className="text-left p-3">Applicant</th>
                  <th className="text-left p-3">Listing</th>
                  <th className="text-left p-3">Move-in & Term</th>
                  <th className="text-left p-3">Status</th>
                  <th className="text-left p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {applications.length === 0 ? (
                  <tr><td colSpan={5} className="p-8 text-center text-[#64748B]">No rental applications yet.</td></tr>
                ) : (
                  applications.map((a) => (
                    <tr key={a._id}>
                      <td className="p-3">
                        <p className="font-semibold text-[#101828]">{a.fullName}</p>
                        <p className="text-xs text-[#64748B]">{a.phone} • {a.email}</p>
                      </td>
                      <td className="p-3 text-xs">{a.listingId?.title || "-"}</td>
                      <td className="p-3 text-xs">{a.moveInDate} • {a.rentalMonths} mo • {a.occupants} pax</td>
                      <td className="p-3"><span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700">{a.status}</span></td>
                      <td className="p-3 space-x-2">
                        <button onClick={() => doInteractionAction("APPLICATION", a._id, "APPROVED")} className="text-xs font-semibold text-emerald-700 hover:underline">Approve</button>
                        <button onClick={() => doInteractionAction("APPLICATION", a._id, "REJECTED")} className="text-xs text-red-600 hover:underline">Reject</button>
                        <Link href="/dashboard/tenants" className="text-xs font-semibold text-[#0F766E] hover:underline">Add Tenant</Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
