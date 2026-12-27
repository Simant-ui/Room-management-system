"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Trash2, Zap, FileText } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";

interface TenantOption {
  _id: string;
  fullName: string;
  phone: string;
  unitNumber: string;
  monthlyRent: number;
  electricityRatePerUnit: number;
  lastMeterReading: number;
  propertyId?: { _id: string; name: string; address?: string };
}

interface LineItem {
  description: string;
  quantity: number;
  rate: number;
}

const fmt = (n: number) => `NPR ${n.toLocaleString("en-NP", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function NewInvoicePage() {
  const router = useRouter();
  const [tenants, setTenants] = useState<TenantOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  const [tenantId, setTenantId] = useState("");
  const [billingMonth, setBillingMonth] = useState(new Date().toISOString().slice(0, 7));
  const [calendarType, setCalendarType] = useState<"AD" | "BS">("AD");
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));

  const [rentAmount, setRentAmount] = useState(0);
  const [elecPrev, setElecPrev] = useState(0);
  const [elecCurr, setElecCurr] = useState(0);
  const [elecRate, setElecRate] = useState(12);
  const [waterAmount, setWaterAmount] = useState(0);
  const [internetAmount, setInternetAmount] = useState(0);
  const [garbageAmount, setGarbageAmount] = useState(0);
  const [parkingAmount, setParkingAmount] = useState(0);
  const [maintenanceAmount, setMaintenanceAmount] = useState(0);
  const [lateFeeAmount, setLateFeeAmount] = useState(0);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [discountReason, setDiscountReason] = useState("");
  const [notes, setNotes] = useState("Please clear the invoice before the due date using Fonepay QR or bank transfer.");
  const [customItems, setCustomItems] = useState<LineItem[]>([]);

  useEffect(() => {
    fetch("/api/tenants?limit=100")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => {
        const list = (d.items || []) as TenantOption[];
        setTenants(list);
        if (list[0]) applyTenantDefaults(list[0]);
      })
      .catch(() => {});
  }, []);

  function applyTenantDefaults(t: TenantOption) {
    setTenantId(t._id);
    setRentAmount(t.monthlyRent ?? 0);
    setElecPrev(t.lastMeterReading ?? 0);
    setElecCurr(t.lastMeterReading ?? 0);
    setElecRate(t.electricityRatePerUnit ?? 12);
  }

  const selectedTenant = tenants.find((t) => t._id === tenantId);
  const elecInvalid = elecCurr < elecPrev;
  const elecUnits = elecInvalid ? 0 : Number((elecCurr - elecPrev).toFixed(2));
  const elecCharge = Number((elecUnits * elecRate).toFixed(2));
  const customTotal = customItems.reduce((s, i) => s + Number(i.quantity || 0) * Number(i.rate || 0), 0);

  const subtotal =
    Number(rentAmount || 0) +
    elecCharge +
    Number(waterAmount || 0) +
    Number(internetAmount || 0) +
    Number(garbageAmount || 0) +
    Number(parkingAmount || 0) +
    Number(maintenanceAmount || 0) +
    Number(lateFeeAmount || 0) +
    customTotal;
  const totalAmount = Math.max(0, Number((subtotal - Number(discountAmount || 0)).toFixed(2)));

  function addCustomItem() {
    setCustomItems((items) => [...items, { description: "", quantity: 1, rate: 0 }]);
  }

  function updateCustomItem(idx: number, patch: Partial<LineItem>) {
    setCustomItems((items) => items.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  }

  function removeCustomItem(idx: number) {
    setCustomItems((items) => items.filter((_, i) => i !== idx));
  }

  async function submitInvoice(isDraft: boolean) {
    setErr("");
    setMsg("");
    if (!tenantId) {
      setErr("Please select a tenant first.");
      return;
    }
    if (elecInvalid) {
      setErr("Current electricity meter reading cannot be less than previous reading.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isDraft,
          tenantId,
          billingMonth,
          calendarType,
          invoiceDate,
          dueDate,
          rentAmount,
          electricityPrevious: elecPrev,
          electricityCurrent: elecCurr,
          electricityRate: elecRate,
          waterAmount,
          internetAmount,
          garbageAmount,
          parkingAmount,
          maintenanceAmount,
          lateFeeAmount,
          discountAmount,
          discountReason,
          customItems,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Failed to create invoice.");
        return;
      }
      setMsg(isDraft ? "Draft invoice saved!" : "Invoice posted & journal entry created!");
      setTimeout(() => router.push("/dashboard/invoices"), 800);
    } catch {
      setErr("Network error while saving invoice.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardShell
      title="Create Rent Invoice"
      subtitle="Clearly itemized billing with live electricity calculation, preview, and double-entry posting."
    >
      <Link href="/dashboard/invoices" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="w-4 h-4" /> Back to Invoices
      </Link>

      {msg && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{msg}</div>}
      {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left: Sectioned Invoice Form */}
        <div className="lg:col-span-2 space-y-5">
          {/* 1. Tenant & Property */}
          <section className="rounded-xl border bg-card p-6 space-y-4 shadow-sm">
            <h2 className="font-semibold text-base border-b pb-2">1. Tenant & Property Details</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-foreground mb-1">Select Tenant & Unit *</label>
                <select
                  value={tenantId}
                  onChange={(e) => {
                    const t = tenants.find((x) => x._id === e.target.value);
                    if (t) applyTenantDefaults(t);
                  }}
                  className="w-full rounded-lg border px-3 py-2 text-sm bg-background"
                >
                  <option value="">Choose an active tenant...</option>
                  {tenants.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.fullName} — {t.propertyId?.name || "Property"} (Unit {t.unitNumber}) • {t.phone}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">Billing Month *</label>
                <input type="month" value={billingMonth} onChange={(e) => setBillingMonth(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm bg-background" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">Calendar Type</label>
                <select value={calendarType} onChange={(e) => setCalendarType(e.target.value as "AD" | "BS")} className="w-full rounded-lg border px-3 py-2 text-sm bg-background">
                  <option value="AD">Gregorian (AD)</option>
                  <option value="BS">Bikram Sambat (BS)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">Invoice Date</label>
                <input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm bg-background" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">Payment Due Date</label>
                <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm bg-background" />
              </div>
            </div>
          </section>

          {/* 2. Monthly Rent */}
          <section className="rounded-xl border bg-card p-6 space-y-4 shadow-sm">
            <h2 className="font-semibold text-base border-b pb-2">2. Monthly Rent Charge</h2>
            <div className="max-w-xs">
              <label className="block text-xs font-semibold text-foreground mb-1">Base Monthly Rent (NPR) *</label>
              <input type="number" min={0} step="0.01" value={rentAmount} onChange={(e) => setRentAmount(Number(e.target.value))} className="w-full rounded-lg border px-3 py-2 text-sm bg-background tabular-nums" />
              <p className="text-[11px] text-muted-foreground mt-1">Auto-filled from tenant lease agreement.</p>
            </div>
          </section>

          {/* 3. Electricity Billing */}
          <section className="rounded-xl border bg-card p-6 space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b pb-2">
              <h2 className="font-semibold text-base flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-[#F59E0B]" /> 3. Electricity Meter Billing
              </h2>
              <span className="text-xs font-semibold text-primary tabular-nums">
                {elecUnits} units × NPR {elecRate} = {fmt(elecCharge)}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Previous Reading (Units)</label>
                <input type="number" min={0} value={elecPrev} onChange={(e) => setElecPrev(Number(e.target.value))} className="w-full rounded-lg border px-3 py-2 text-sm bg-background tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Current Reading (Units)</label>
                <input type="number" min={0} value={elecCurr} onChange={(e) => setElecCurr(Number(e.target.value))} className={`w-full rounded-lg border px-3 py-2 text-sm bg-background tabular-nums ${elecInvalid ? "border-red-500" : ""}`} />
                {elecInvalid && <p className="text-[11px] text-red-600 mt-1">Cannot be less than previous reading.</p>}
              </div>
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Rate per Unit (NPR)</label>
                <input type="number" min={0} step="0.01" value={elecRate} onChange={(e) => setElecRate(Number(e.target.value))} className="w-full rounded-lg border px-3 py-2 text-sm bg-background tabular-nums" />
              </div>
            </div>
          </section>

          {/* 4. Water & Additional Charges */}
          <section className="rounded-xl border bg-card p-6 space-y-4 shadow-sm">
            <h2 className="font-semibold text-base border-b pb-2">4. Utilities & Additional Charges (NPR)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Water Charge (NPR)</label>
                <input type="number" min={0} value={waterAmount} onChange={(e) => setWaterAmount(Number(e.target.value))} placeholder="e.g. 500" className="w-full rounded-lg border px-3 py-2 text-sm bg-background tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Internet Charge (NPR)</label>
                <input type="number" min={0} value={internetAmount} onChange={(e) => setInternetAmount(Number(e.target.value))} placeholder="e.g. 1000" className="w-full rounded-lg border px-3 py-2 text-sm bg-background tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Garbage Fee (NPR)</label>
                <input type="number" min={0} value={garbageAmount} onChange={(e) => setGarbageAmount(Number(e.target.value))} placeholder="e.g. 300" className="w-full rounded-lg border px-3 py-2 text-sm bg-background tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Parking Charge (NPR)</label>
                <input type="number" min={0} value={parkingAmount} onChange={(e) => setParkingAmount(Number(e.target.value))} placeholder="e.g. 500" className="w-full rounded-lg border px-3 py-2 text-sm bg-background tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Maintenance Fee (NPR)</label>
                <input type="number" min={0} value={maintenanceAmount} onChange={(e) => setMaintenanceAmount(Number(e.target.value))} placeholder="e.g. 0" className="w-full rounded-lg border px-3 py-2 text-sm bg-background tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Late Fee (NPR)</label>
                <input type="number" min={0} value={lateFeeAmount} onChange={(e) => setLateFeeAmount(Number(e.target.value))} placeholder="e.g. 0" className="w-full rounded-lg border px-3 py-2 text-sm bg-background tabular-nums" />
              </div>
            </div>

            <div className="pt-3 border-t space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase text-muted-foreground">Custom Line Items</span>
                <button type="button" onClick={addCustomItem} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                  <Plus className="w-3.5 h-3.5" /> Add Line Item
                </button>
              </div>
              {customItems.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    placeholder="Item description"
                    value={item.description}
                    onChange={(e) => updateCustomItem(idx, { description: e.target.value })}
                    className="col-span-6 rounded-lg border px-2.5 py-1.5 text-sm bg-background"
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="Qty"
                    value={item.quantity}
                    onChange={(e) => updateCustomItem(idx, { quantity: Number(e.target.value) })}
                    className="col-span-2 rounded-lg border px-2.5 py-1.5 text-sm bg-background tabular-nums"
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="Rate"
                    value={item.rate}
                    onChange={(e) => updateCustomItem(idx, { rate: Number(e.target.value) })}
                    className="col-span-3 rounded-lg border px-2.5 py-1.5 text-sm bg-background tabular-nums"
                  />
                  <button type="button" onClick={() => removeCustomItem(idx)} className="col-span-1 text-red-600 hover:bg-red-50 rounded p-1.5 flex justify-center">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* 5. Discounts & Notes */}
          <section className="rounded-xl border bg-card p-6 space-y-4 shadow-sm">
            <h2 className="font-semibold text-base border-b pb-2">5. Discounts & Notes</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Discount Amount (NPR)</label>
                <input type="number" min={0} value={discountAmount} onChange={(e) => setDiscountAmount(Number(e.target.value))} className="w-full rounded-lg border px-3 py-2 text-sm bg-background tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Discount Reason (optional)</label>
                <input placeholder="e.g. Early payment rebate" value={discountReason} onChange={(e) => setDiscountReason(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm bg-background" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold mb-1">Invoice Notes / Payment Instructions</label>
                <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm bg-background" />
              </div>
            </div>
          </section>
        </div>

        {/* Right: Sticky Live Invoice Summary & Preview */}
        <aside className="lg:sticky lg:top-20 rounded-xl border bg-card shadow-sm overflow-hidden">
          <div className="bg-[#0F766E] text-white p-5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-base flex items-center gap-1.5">
                <FileText className="w-4 h-4" /> Live Invoice Preview
              </span>
              <span className="text-[11px] bg-white/15 px-2 py-0.5 rounded">{billingMonth}</span>
            </div>
            <p className="text-xs text-teal-100 mt-1">
              {selectedTenant ? `${selectedTenant.fullName} • Unit ${selectedTenant.unitNumber}` : "Select a tenant"}
            </p>
          </div>

          <div className="p-5 space-y-2.5 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Monthly Rent</span><span className="tabular-nums">{fmt(rentAmount)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Electricity ({elecUnits} u)</span><span className="tabular-nums">{fmt(elecCharge)}</span></div>
            {waterAmount > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Water</span><span className="tabular-nums">{fmt(waterAmount)}</span></div>}
            {internetAmount > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Internet</span><span className="tabular-nums">{fmt(internetAmount)}</span></div>}
            {garbageAmount > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Garbage</span><span className="tabular-nums">{fmt(garbageAmount)}</span></div>}
            {parkingAmount > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Parking</span><span className="tabular-nums">{fmt(parkingAmount)}</span></div>}
            {maintenanceAmount > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Maintenance</span><span className="tabular-nums">{fmt(maintenanceAmount)}</span></div>}
            {lateFeeAmount > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Late Fee</span><span className="tabular-nums">{fmt(lateFeeAmount)}</span></div>}
            {customTotal > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Custom Items</span><span className="tabular-nums">{fmt(customTotal)}</span></div>}

            <div className="flex justify-between pt-2 border-t text-xs text-muted-foreground">
              <span>Subtotal</span>
              <span className="tabular-nums">{fmt(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-xs text-[#16A34A]">
                <span>Discount</span>
                <span className="tabular-nums">- {fmt(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t font-bold text-base">
              <span>Total Payable</span>
              <span className="text-primary tabular-nums">{fmt(totalAmount)}</span>
            </div>

            <div className="pt-4 space-y-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => void submitInvoice(false)}
                className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-60"
              >
                {saving ? "Posting..." : "Generate & Post Invoice"}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void submitInvoice(true)}
                className="w-full py-2 rounded-lg border bg-card text-sm font-medium hover:bg-muted disabled:opacity-60"
              >
                Save as Draft
              </button>
              <Link href="/dashboard/invoices" className="block text-center py-1.5 text-xs text-muted-foreground hover:text-foreground">
                Cancel
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </DashboardShell>
  );
}
