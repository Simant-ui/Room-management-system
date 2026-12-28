"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { PublicHeader } from "@/components/PublicHeader";
import {
  MapPin,
  BedDouble,
  Bath,
  Building2,
  ShieldCheck,
  ArrowLeft,
  Phone,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

interface ListingDetail {
  _id: string;
  slug: string;
  title: string;
  category: string;
  description: string;
  monthlyRent: number;
  securityDeposit: number;
  negotiable: boolean;
  minRentalMonths: number;
  district: string;
  localArea?: string;
  publicAddress: string;
  bedrooms: number;
  bathrooms: number;
  kitchens: number;
  floorNumber: number;
  furnishing: string;
  facilities: string[];
  images: string[];
  houseRules?: string;
  visitSchedule?: string;
  contact: {
    name: string;
    phone: string | null;
    email: string | null;
  };
  isVerified: boolean;
  isFeatured: boolean;
}

function fmtNpr(amount: number) {
  return `NPR ${Number(amount || 0).toLocaleString("en-IN")}`;
}

export default function ListingDetailsPage() {
  const params = useParams<{ id: string }>();
  const slug = params?.id || "";
  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [activeImg, setActiveImg] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"INQUIRY" | "VISIT" | "APPLICATION" | "REPORT">("INQUIRY");
  const [sentMsg, setSentMsg] = useState("");
  const [formErr, setFormErr] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
    moveInDate: "",
    preferredDate: "",
    preferredTime: "11:00 AM",
    rentalMonths: "12",
    occupants: "1",
    reason: "Misleading information",
  });

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    fetch(`/api/marketplace/listings/${slug}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Not found");
        setListing(d.listing);
      })
      .catch((e) => setError(e.message || "Property not found."))
      .finally(() => setLoading(false));
  }, [slug]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!listing) return;
    setSubmitting(true);
    setFormErr("");
    setSentMsg("");
    try {
      const payload =
        mode === "INQUIRY"
          ? { type: "INQUIRY", listingId: listing._id, name: form.name, email: form.email, phone: form.phone, moveInDate: form.moveInDate, message: form.message }
          : mode === "VISIT"
            ? { type: "VISIT", listingId: listing._id, name: form.name, email: form.email, phone: form.phone, preferredDate: form.preferredDate, preferredTime: form.preferredTime, notes: form.message }
            : mode === "APPLICATION"
              ? { type: "APPLICATION", listingId: listing._id, name: form.name, email: form.email, phone: form.phone, moveInDate: form.moveInDate, rentalMonths: Number(form.rentalMonths), occupants: Number(form.occupants), notes: form.message }
              : { type: "REPORT", listingId: listing._id, name: form.name, email: form.email, reason: form.reason, details: form.message };

      const res = await fetch("/api/marketplace/interactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (!res.ok) {
        setFormErr(d.error || "Please check all required fields.");
        return;
      }
      setSentMsg(d.message || "Submitted successfully.");
      setForm({ ...form, message: "" });
    } catch {
      setFormErr("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#101828]">
      <PublicHeader />
      <main className="flex-1 max-w-6xl w-full mx-auto px-5 py-8 space-y-6">
        <Link href="/marketplace" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:underline">
          <ArrowLeft className="w-4 h-4" /> Back to Marketplace
        </Link>

        {loading ? (
          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-12 text-center text-sm text-[#64748B]">
            Loading property details...
          </div>
        ) : error || !listing ? (
          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-12 text-center space-y-3">
            <h1 className="text-xl font-bold">{error || "Listing unavailable"}</h1>
            <Link href="/marketplace" className="inline-block px-5 py-2.5 rounded-xl bg-[#0F766E] text-white text-sm font-semibold">
              Explore Properties
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Details */}
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-2xl bg-white border border-[#E2E8F0] overflow-hidden">
                <div className="h-72 sm:h-96 bg-[#F0F9F7] flex items-center justify-center">
                  {listing.images?.[activeImg] ? (
                    <img src={listing.images[activeImg]} alt={listing.title} className="w-full h-full object-cover" />
                  ) : (
                    <Building2 className="w-16 h-16 text-[#0F766E]/30" />
                  )}
                </div>
                {listing.images && listing.images.length > 1 && (
                  <div className="p-3 flex gap-2 overflow-x-auto border-t border-[#E2E8F0]">
                    {listing.images.map((img, i) => (
                      <button
                        key={img}
                        onClick={() => setActiveImg(i)}
                        className={`w-20 h-14 rounded-lg overflow-hidden border-2 shrink-0 ${activeImg === i ? "border-[#0F766E]" : "border-transparent"}`}
                      >
                        <img src={img} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-[#F0F9F7] text-[#0F766E] text-xs font-bold">
                    {listing.category.replace(/_/g, " ")}
                  </span>
                  {listing.isVerified && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0F766E] text-white text-xs font-bold">
                      <ShieldCheck className="w-3.5 h-3.5" /> Verified
                    </span>
                  )}
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101828]">{listing.title}</h1>
                <p className="text-sm text-[#475569] flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#0F766E]" />
                  {listing.publicAddress} ({listing.localArea ? `${listing.localArea}, ` : ""}{listing.district})
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  <div className="rounded-xl bg-[#F0F9F7] p-3">
                    <p className="text-[11px] text-[#475569]">Monthly Rent</p>
                    <p className="text-base font-bold text-[#0F766E]">{fmtNpr(listing.monthlyRent)}</p>
                  </div>
                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                    <p className="text-[11px] text-[#64748B]">Deposit</p>
                    <p className="text-base font-bold">{fmtNpr(listing.securityDeposit)}</p>
                  </div>
                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                    <p className="text-[11px] text-[#64748B] flex items-center gap-1"><BedDouble className="w-3.5 h-3.5" /> Rooms</p>
                    <p className="text-base font-bold">{listing.bedrooms} Bed • {listing.bathrooms} Bath</p>
                  </div>
                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                    <p className="text-[11px] text-[#64748B]">Furnishing</p>
                    <p className="text-sm font-bold">{listing.furnishing.replace(/_/g, " ")}</p>
                  </div>
                </div>

                <div className="pt-2 space-y-2">
                  <h2 className="font-bold text-base">About this property</h2>
                  <p className="text-sm text-[#475569] leading-relaxed whitespace-pre-line">{listing.description}</p>
                </div>

                {listing.facilities.length > 0 && (
                  <div className="pt-2 space-y-2">
                    <h2 className="font-bold text-base">Facilities & Amenities</h2>
                    <div className="flex flex-wrap gap-2">
                      {listing.facilities.map((f) => (
                        <span key={f} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F0F9F7] border border-[#CCFBF1] text-[#0F766E] text-xs font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {f.replace(/_/g, " ")}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {listing.houseRules && (
                  <div className="pt-2 space-y-1">
                    <h2 className="font-bold text-base">House Rules</h2>
                    <p className="text-sm text-[#475569]">{listing.houseRules}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Right Sidebar: Contact & Forms */}
            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4 sticky top-20">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-[#64748B]">Listed by</p>
                    <p className="font-bold text-[#101828]">{listing.contact.name}</p>
                  </div>
                  {listing.contact.phone && (
                    <a href={`tel:${listing.contact.phone}`} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F0F9F7] text-[#0F766E] text-xs font-bold">
                      <Phone className="w-3.5 h-3.5" /> {listing.contact.phone}
                    </a>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#F8FAFC] p-1 border border-[#E2E8F0] text-[11px] font-semibold">
                  {(["INQUIRY", "VISIT", "APPLICATION", "REPORT"] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => {
                        setMode(m);
                        setSentMsg("");
                        setFormErr("");
                      }}
                      className={`py-2 rounded-lg transition-colors ${mode === m ? "bg-[#0F766E] text-white" : "text-[#475569]"}`}
                    >
                      {m === "INQUIRY" ? "Inquire" : m === "VISIT" ? "Visit" : m === "APPLICATION" ? "Apply" : "Report"}
                    </button>
                  ))}
                </div>

                {sentMsg && (
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">{sentMsg}</div>
                )}
                {formErr && (
                  <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">{formErr}</div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3">
                  <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                  <input required type="email" placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                  {mode !== "REPORT" && (
                    <input required placeholder="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                  )}
                  {mode === "VISIT" && (
                    <div className="grid grid-cols-2 gap-2">
                      <input required type="date" value={form.preferredDate} onChange={(e) => setForm({ ...form, preferredDate: e.target.value })} className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                      <input required placeholder="e.g., 11:00 AM" value={form.preferredTime} onChange={(e) => setForm({ ...form, preferredTime: e.target.value })} className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                    </div>
                  )}
                  {mode === "APPLICATION" && (
                    <div className="grid grid-cols-3 gap-2">
                      <input required type="date" value={form.moveInDate} onChange={(e) => setForm({ ...form, moveInDate: e.target.value })} className="col-span-1 rounded-lg border border-[#E2E8F0] px-2 py-2 text-xs" />
                      <input required type="number" min={1} placeholder="Months" value={form.rentalMonths} onChange={(e) => setForm({ ...form, rentalMonths: e.target.value })} className="rounded-lg border border-[#E2E8F0] px-2 py-2 text-xs" />
                      <input required type="number" min={1} placeholder="People" value={form.occupants} onChange={(e) => setForm({ ...form, occupants: e.target.value })} className="rounded-lg border border-[#E2E8F0] px-2 py-2 text-xs" />
                    </div>
                  )}
                  {mode === "REPORT" && (
                    <select value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white">
                      <option>Misleading information</option>
                      <option>Already rented</option>
                      <option>Suspicious or scam</option>
                      <option>Duplicate listing</option>
                    </select>
                  )}
                  <textarea
                    required={mode === "INQUIRY"}
                    rows={3}
                    placeholder={mode === "REPORT" ? "Tell us what looks wrong..." : "Write a message to the owner..."}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className={`w-full py-2.5 rounded-xl text-sm font-semibold text-white transition-colors disabled:opacity-60 ${mode === "REPORT" ? "bg-red-600 hover:bg-red-700" : "bg-[#0F766E] hover:bg-[#115E59]"}`}
                  >
                    {submitting
                      ? "Sending..."
                      : mode === "INQUIRY"
                        ? "Send Inquiry"
                        : mode === "VISIT"
                          ? "Request Property Visit"
                          : mode === "APPLICATION"
                            ? "Submit Rental Application"
                            : "Submit Report"}
                  </button>
                </form>

                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2 text-[11px] text-amber-800">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Safety Tip: Always inspect the property in person and verify ownership before making any advance payment.</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
