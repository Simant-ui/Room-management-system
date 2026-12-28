"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { DashboardShell } from "@/components/DashboardShell";
import { Upload, X, Star, ArrowLeft, Save, Send } from "lucide-react";

const CATEGORIES = [
  "SINGLE_ROOM",
  "DOUBLE_ROOM",
  "FLAT",
  "APARTMENT",
  "HOUSE",
  "SHOP",
  "SHUTTER",
  "OFFICE",
  "HOSTEL",
  "HOSTEL_BED",
  "WAREHOUSE",
  "PARKING",
  "COMMERCIAL",
  "OTHER",
];

const FACILITIES = [
  "WIFI",
  "WATER_SUPPLY",
  "ELECTRICITY",
  "ATTACHED_BATHROOM",
  "SEPARATE_KITCHEN",
  "PARKING",
  "CCTV",
  "SECURITY",
  "BALCONY",
  "LIFT",
  "GARDEN",
  "AC",
  "PET_FRIENDLY",
  "ROAD_ACCESS",
  "BACKUP_POWER",
];

interface PropertyOpt {
  _id: string;
  name: string;
  city: string;
  address: string;
}

interface UnitOpt {
  _id: string;
  unitNumber: string;
  floorNumber: number;
  buildingName?: string;
  monthlyRent: number;
  occupancyStatus: string;
}

interface UploadedImg {
  key: string;
  url: string;
}

export default function NewMarketplaceListingPage() {
  const router = useRouter();
  const [properties, setProperties] = useState<PropertyOpt[]>([]);
  const [units, setUnits] = useState<UnitOpt[]>([]);
  const [images, setImages] = useState<UploadedImg[]>([]);
  const [coverKey, setCoverKey] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    propertyId: "",
    unitId: "",
    title: "",
    category: "FLAT",
    description: "",
    monthlyRent: "",
    securityDeposit: "0",
    negotiable: false,
    minRentalMonths: "6",
    includedCharges: "",
    additionalCharges: "",
    province: "Bagmati",
    district: "Kathmandu",
    municipality: "",
    wardNumber: "",
    localArea: "",
    publicAddress: "",
    bedrooms: "2",
    bathrooms: "1",
    kitchens: "1",
    areaSqFt: "",
    floorNumber: "1",
    furnishing: "SEMI_FURNISHED",
    maxOccupants: "",
    parkingAvailable: false,
    facilities: [] as string[],
    availableFrom: new Date().toISOString().slice(0, 10),
    houseRules: "",
    utilityNotes: "",
    visitSchedule: "By appointment",
    contactName: "",
    contactPhone: "",
    contactEmail: "",
    preferredContact: "PHONE",
    featuredRequested: false,
  });

  useEffect(() => {
    fetch("/api/properties?limit=50")
      .then((r) => r.json())
      .then((d) => setProperties(d.items || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!form.propertyId) {
      setUnits([]);
      return;
    }
    const p = properties.find((x) => x._id === form.propertyId);
    if (p) {
      setForm((f) => ({
        ...f,
        district: f.district || p.city,
        publicAddress: f.publicAddress || p.address,
      }));
    }
    fetch(`/api/units?propertyId=${form.propertyId}`)
      .then((r) => r.json())
      .then((d) => setUnits((d.items || []).filter((u: UnitOpt) => u.occupancyStatus !== "OCCUPIED")))
      .catch(() => {});
  }, [form.propertyId, properties]);

  function onSelectUnit(unitId: string) {
    const u = units.find((x) => x._id === unitId);
    setForm((f) => ({
      ...f,
      unitId,
      monthlyRent: u ? String(u.monthlyRent) : f.monthlyRent,
      floorNumber: u ? String(u.floorNumber) : f.floorNumber,
    }));
  }

  function toggleFacility(fac: string) {
    setForm((f) => ({
      ...f,
      facilities: f.facilities.includes(fac)
        ? f.facilities.filter((x) => x !== fac)
        : [...f.facilities, fac],
    }));
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    setError("");
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/owner/marketplace/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Upload failed");
        setImages((prev) => {
          const next = [...prev, { key: data.key, url: data.url }];
          if (!coverKey) setCoverKey(data.key);
          return next;
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function submitListing(action: "DRAFT" | "SUBMIT") {
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/owner/marketplace/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          monthlyRent: Number(form.monthlyRent),
          securityDeposit: Number(form.securityDeposit || 0),
          minRentalMonths: Number(form.minRentalMonths || 1),
          bedrooms: Number(form.bedrooms || 0),
          bathrooms: Number(form.bathrooms || 0),
          kitchens: Number(form.kitchens || 0),
          areaSqFt: form.areaSqFt ? Number(form.areaSqFt) : undefined,
          floorNumber: Number(form.floorNumber || 0),
          maxOccupants: form.maxOccupants ? Number(form.maxOccupants) : undefined,
          imageKeys: images.map((i) => i.key),
          coverImageKey: coverKey || images[0]?.key,
          action,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Please check all required fields.");
        return;
      }
      router.push("/dashboard/marketplace");
    } catch {
      setError("Network error while saving listing.");
    } finally {
      setSaving(false);
    }
  }

  const inputCls =
    "w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]";
  const labelCls = "block text-xs font-semibold text-[#475569] mb-1";

  return (
    <DashboardShell
      title="Add New Marketplace Listing"
      subtitle="Publish an available rental unit to the RentSathi public marketplace."
    >
      <div className="max-w-4xl space-y-6">
        <Link href="/dashboard/marketplace" className="inline-flex items-center gap-1.5 text-sm text-[#0F766E] font-medium hover:underline">
          <ArrowLeft className="w-4 h-4" /> Back to My Listings
        </Link>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        {/* Section 1: Property & Basic Info */}
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
          <h2 className="text-base font-bold text-[#101828]">1. Property & Basic Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Select Property *</label>
              <select className={inputCls} value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value, unitId: "" })}>
                <option value="">Choose a property...</option>
                {properties.map((p) => (
                  <option key={p._id} value={p._id}>{p.name} ({p.city})</option>
                ))}
              </select>
              {properties.length === 0 && (
                <Link href="/dashboard/properties" className="text-xs text-[#0F766E] underline mt-1 inline-block">
                  Create a property first →
                </Link>
              )}
            </div>
            <div>
              <label className={labelCls}>Select Available Unit (Optional)</label>
              <select className={inputCls} value={form.unitId} onChange={(e) => onSelectUnit(e.target.value)} disabled={!form.propertyId}>
                <option value="">Whole property / General listing</option>
                {units.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.buildingName || "Main"} • Floor {u.floorNumber} • Unit {u.unitNumber} (NPR {u.monthlyRent})
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className={labelCls}>Listing Title *</label>
              <input className={inputCls} placeholder="e.g., Sunny 2BHK Flat in Baneshwor with Parking" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Category *</label>
              <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c.replace(/_/g, " ")}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Furnishing Status</label>
              <select className={inputCls} value={form.furnishing} onChange={(e) => setForm({ ...form, furnishing: e.target.value })}>
                <option value="UNFURNISHED">Unfurnished</option>
                <option value="SEMI_FURNISHED">Semi-Furnished</option>
                <option value="FULLY_FURNISHED">Fully Furnished</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className={labelCls}>Description *</label>
              <textarea rows={4} className={inputCls} placeholder="Describe the space, neighborhood, sunlight, nearby landmarks..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
          </div>
        </div>

        {/* Section 2: Pricing & Location */}
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
          <h2 className="text-base font-bold text-[#101828]">2. Pricing & Location</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Monthly Rent (NPR) *</label>
              <input type="number" min={0} className={inputCls} value={form.monthlyRent} onChange={(e) => setForm({ ...form, monthlyRent: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Security Deposit (NPR)</label>
              <input type="number" min={0} className={inputCls} value={form.securityDeposit} onChange={(e) => setForm({ ...form, securityDeposit: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Min Rental (Months)</label>
              <input type="number" min={1} className={inputCls} value={form.minRentalMonths} onChange={(e) => setForm({ ...form, minRentalMonths: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>District *</label>
              <input className={inputCls} value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Local Area</label>
              <input className={inputCls} placeholder="e.g., New Baneshwor" value={form.localArea} onChange={(e) => setForm({ ...form, localArea: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Public Address *</label>
              <input className={inputCls} value={form.publicAddress} onChange={(e) => setForm({ ...form, publicAddress: e.target.value })} />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-[#334155]">
            <input type="checkbox" checked={form.negotiable} onChange={(e) => setForm({ ...form, negotiable: e.target.checked })} />
            Rent is negotiable
          </label>
        </div>

        {/* Section 3: Details & Facilities */}
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
          <h2 className="text-base font-bold text-[#101828]">3. Room Details & Facilities</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div><label className={labelCls}>Bedrooms</label><input type="number" min={0} className={inputCls} value={form.bedrooms} onChange={(e) => setForm({ ...form, bedrooms: e.target.value })} /></div>
            <div><label className={labelCls}>Bathrooms</label><input type="number" min={0} className={inputCls} value={form.bathrooms} onChange={(e) => setForm({ ...form, bathrooms: e.target.value })} /></div>
            <div><label className={labelCls}>Kitchens</label><input type="number" min={0} className={inputCls} value={form.kitchens} onChange={(e) => setForm({ ...form, kitchens: e.target.value })} /></div>
            <div><label className={labelCls}>Floor Number</label><input type="number" className={inputCls} value={form.floorNumber} onChange={(e) => setForm({ ...form, floorNumber: e.target.value })} /></div>
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            {FACILITIES.map((fac) => (
              <button
                type="button"
                key={fac}
                onClick={() => toggleFacility(fac)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  form.facilities.includes(fac)
                    ? "bg-[#0F766E] text-white border-[#0F766E]"
                    : "bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]"
                }`}
              >
                {fac.replace(/_/g, " ")}
              </button>
            ))}
          </div>
        </div>

        {/* Section 4: Photos */}
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
          <h2 className="text-base font-bold text-[#101828]">4. Property Photos</h2>
          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-[#0F766E] bg-[#F0F9F7] text-[#0F766E] text-sm font-semibold cursor-pointer">
            <Upload className="w-4 h-4" />
            {uploading ? "Uploading..." : "Upload Photos (JPG, PNG, WebP)"}
            <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={handleFileUpload} className="hidden" />
          </label>
          {images.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {images.map((img) => (
                <div key={img.key} className={`relative rounded-xl overflow-hidden border-2 ${coverKey === img.key ? "border-[#0F766E]" : "border-[#E2E8F0]"}`}>
                  <img src={img.url} alt="" className="w-full h-28 object-cover" />
                  <button
                    type="button"
                    onClick={() => setCoverKey(img.key)}
                    className="absolute bottom-1 left-1 px-2 py-0.5 rounded bg-white/90 text-[10px] font-semibold text-[#0F766E] inline-flex items-center gap-1"
                  >
                    <Star className="w-3 h-3" /> {coverKey === img.key ? "Cover" : "Set Cover"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((x) => x.key !== img.key))}
                    className="absolute top-1 right-1 p-1 rounded-full bg-white/90 text-red-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 5: Public Contact & Availability */}
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
          <h2 className="text-base font-bold text-[#101828]">5. Public Contact & Availability</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div><label className={labelCls}>Contact Name *</label><input className={inputCls} value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} /></div>
            <div><label className={labelCls}>Public Phone *</label><input className={inputCls} value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} /></div>
            <div><label className={labelCls}>Available From</label><input type="date" className={inputCls} value={form.availableFrom} onChange={(e) => setForm({ ...form, availableFrom: e.target.value })} /></div>
          </div>
          <div>
            <label className={labelCls}>House Rules (Optional)</label>
            <textarea rows={2} className={inputCls} value={form.houseRules} onChange={(e) => setForm({ ...form, houseRules: e.target.value })} />
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-[#334155]">
            <input type="checkbox" checked={form.featuredRequested} onChange={(e) => setForm({ ...form, featuredRequested: e.target.checked })} />
            Request Featured placement (subject to admin approval)
          </label>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap justify-end gap-3 pb-8">
          <button
            type="button"
            disabled={saving}
            onClick={() => submitListing("DRAFT")}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm font-semibold text-[#334155] hover:bg-[#F8FAFC] disabled:opacity-60"
          >
            <Save className="w-4 h-4" /> Save as Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => submitListing("SUBMIT")}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold disabled:opacity-60"
          >
            <Send className="w-4 h-4" /> {saving ? "Saving..." : "Submit for Approval"}
          </button>
        </div>
      </div>
    </DashboardShell>
  );
}
