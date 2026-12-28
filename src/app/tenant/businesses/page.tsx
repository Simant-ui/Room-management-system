"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { TenantShell } from "@/components/TenantShell";
import { Briefcase, Plus, Archive, Building2, Check, X } from "lucide-react";

const BIZ_TYPES = [
  "RETAIL_SHOP",
  "CLOTHING_STORE",
  "RESTAURANT",
  "CAFE",
  "IT_COMPANY",
  "OFFICE",
  "WAREHOUSE",
  "MANUFACTURING",
  "CONSULTANCY",
  "SALON",
  "EDUCATION",
  "OTHER",
];

interface RentalOpt {
  _id: string;
  unitNumber: string;
  monthlyRent: number;
  propertyId?: { name?: string; city?: string };
  organizationId?: { name?: string };
}

interface BusinessRow {
  _id: string;
  businessName: string;
  businessType: string;
  panNumber?: string;
  vatNumber?: string;
  phone?: string;
  email?: string;
  address?: string;
  assignedTenantIds: string[];
  stats: {
    rentalsCount: number;
    monthlyRent: number;
    totalInvoiced: number;
    totalPaid: number;
    totalOutstanding: number;
    depositsHeld: number;
  };
}

const fmt = (n: number) => `NPR ${Number(n || 0).toLocaleString("en-NP", { maximumFractionDigits: 0 })}`;

export default function TenantBusinessesPage() {
  const [businesses, setBusinesses] = useState<BusinessRow[]>([]);
  const [rentals, setRentals] = useState<RentalOpt[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    businessName: "",
    businessType: "RETAIL_SHOP",
    panNumber: "",
    vatNumber: "",
    phone: "",
    email: "",
    address: "",
    description: "",
    assignedTenantIds: [] as string[],
  });

  async function loadAll() {
    setLoading(true);
    try {
      const r = await fetch("/api/tenant/businesses");
      if (r.ok) {
        const d = await r.json();
        setBusinesses(d.businesses || []);
        setRentals(d.rentals || []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  function toggleRental(tid: string) {
    setForm((f) => ({
      ...f,
      assignedTenantIds: f.assignedTenantIds.includes(tid)
        ? f.assignedTenantIds.filter((x) => x !== tid)
        : [...f.assignedTenantIds, tid],
    }));
  }

  async function createBusiness(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setToast("");
    try {
      const res = await fetch("/api/tenant/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await res.json().catch(() => null);
      if (res.ok) {
        setToast(`Business "${form.businessName}" created successfully.`);
        setForm({
          businessName: "",
          businessType: "RETAIL_SHOP",
          panNumber: "",
          vatNumber: "",
          phone: "",
          email: "",
          address: "",
          description: "",
          assignedTenantIds: [],
        });
        setShowForm(false);
        void loadAll();
      } else {
        setToast(d?.error || "Could not create business.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function archiveBusiness(id: string) {
    const res = await fetch(`/api/tenant/businesses/${id}`, { method: "DELETE" });
    if (res.ok) {
      setToast("Business profile archived.");
      void loadAll();
    }
  }

  async function toggleAssign(biz: BusinessRow, tid: string) {
    const next = biz.assignedTenantIds.includes(tid)
      ? biz.assignedTenantIds.filter((x) => x !== tid)
      : [...biz.assignedTenantIds, tid];
    const res = await fetch(`/api/tenant/businesses/${biz._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assignedTenantIds: next }),
    });
    if (res.ok) {
      void loadAll();
    }
  }

  return (
    <TenantShell
      title="My Businesses"
      subtitle="Organize your rented properties under separate business profiles using one tenant account."
    >
      {toast && (
        <div className="rounded-xl bg-[#F0F9F7] border border-[#CCFBF1] px-4 py-3 text-sm text-[#0F766E] flex items-center justify-between">
          <span>{toast}</span>
          <button onClick={() => setToast("")} className="text-xs font-semibold underline">Dismiss</button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#475569]">
          Active businesses: <strong className="text-[#101828]">{businesses.length}</strong> • Linked rentals:{" "}
          <strong className="text-[#101828]">{rentals.length}</strong>
        </p>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? "Cancel" : "Add Business Profile"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={createBusiness} className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
          <h2 className="font-bold text-base text-[#101828]">Create Business Profile</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">Business Name *</label>
              <input required value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} placeholder="e.g., Daisy Hubb Clothing" className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">Business Type</label>
              <select value={form.businessType} onChange={(e) => setForm({ ...form, businessType: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white">
                {BIZ_TYPES.map((t) => <option key={t} value={t}>{t.replace(/_/g, " ")}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">PAN Number</label>
              <input value={form.panNumber} onChange={(e) => setForm({ ...form, panNumber: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">VAT Number (Optional)</label>
              <input value={form.vatNumber} onChange={(e) => setForm({ ...form, vatNumber: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">Address</label>
              <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
            </div>
          </div>

          {rentals.length > 0 && (
            <div className="space-y-2 pt-2">
              <p className="text-xs font-semibold text-[#475569]">Assign Your Authorized Rentals (Optional)</p>
              <div className="flex flex-wrap gap-2">
                {rentals.map((r) => {
                  const selected = form.assignedTenantIds.includes(r._id);
                  return (
                    <button
                      key={r._id}
                      type="button"
                      onClick={() => toggleRental(r._id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                        selected ? "bg-[#0F766E] text-white border-[#0F766E]" : "bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]"
                      }`}
                    >
                      {selected && <Check className="w-3 h-3" />}
                      {r.propertyId?.name} • Unit {r.unitNumber}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button disabled={saving} className="px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold disabled:opacity-60">
            {saving ? "Saving..." : "Save Business Profile"}
          </button>
        </form>
      )}

      {loading ? (
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-10 text-center text-sm text-[#64748B]">
          Loading your business profiles...
        </div>
      ) : businesses.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-12 text-center space-y-3">
          <Briefcase className="w-10 h-10 text-[#0F766E]/60 mx-auto" />
          <h2 className="text-lg font-bold text-[#101828]">No business profiles yet</h2>
          <p className="text-sm text-[#64748B] max-w-md mx-auto">
            Create a business profile to group shops, offices, or warehouses under one dashboard and track business-wise rent expenses.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {businesses.map((b) => (
            <div key={b._id} className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#CCFBF1] text-[#0F766E]">
                    {b.businessType.replace(/_/g, " ")}
                  </span>
                  <h3 className="text-lg font-bold text-[#101828] mt-1">{b.businessName}</h3>
                  <p className="text-xs text-[#64748B]">
                    {b.address || "Nepal"} {b.panNumber ? `• PAN: ${b.panNumber}` : ""}
                  </p>
                </div>
                <button
                  onClick={() => archiveBusiness(b._id)}
                  className="p-2 rounded-lg border border-[#E2E8F0] text-[#64748B] hover:text-red-600"
                  title="Archive business"
                >
                  <Archive className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="rounded-lg bg-[#F8FAFC] p-2.5"><p className="text-[#64748B]">Branches</p><p className="font-bold text-sm">{b.stats.rentalsCount}</p></div>
                <div className="rounded-lg bg-[#F8FAFC] p-2.5"><p className="text-[#64748B]">Monthly Rent</p><p className="font-bold text-sm text-[#0F766E]">{fmt(b.stats.monthlyRent)}</p></div>
                <div className="rounded-lg bg-[#F8FAFC] p-2.5"><p className="text-[#64748B]">Paid</p><p className="font-bold text-sm">{fmt(b.stats.totalPaid)}</p></div>
                <div className="rounded-lg bg-[#F8FAFC] p-2.5"><p className="text-[#64748B]">Outstanding</p><p className={`font-bold text-sm ${b.stats.totalOutstanding > 0 ? "text-red-600" : "text-emerald-600"}`}>{fmt(b.stats.totalOutstanding)}</p></div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[#E2E8F0]">
                <p className="text-[11px] font-semibold text-[#64748B] uppercase">Assign / Remove Rentals</p>
                <div className="flex flex-wrap gap-1.5">
                  {rentals.map((r) => {
                    const active = b.assignedTenantIds.includes(r._id);
                    return (
                      <button
                        key={r._id}
                        type="button"
                        onClick={() => toggleAssign(b, r._id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                          active ? "bg-[#0F766E] text-white border-[#0F766E]" : "bg-white text-[#475569] border-[#E2E8F0]"
                        }`}
                      >
                        <Building2 className="w-3 h-3" /> {r.propertyId?.name} #{r.unitNumber}
                      </button>
                    );
                  })}
                </div>
              </div>

              <Link
                href={`/tenant/bills?businessId=${b._id}`}
                className="inline-block text-xs font-semibold text-[#0F766E] hover:underline"
              >
                View {b.businessName} Bills & Expenses →
              </Link>
            </div>
          ))}
        </div>
      )}
    </TenantShell>
  );
}
