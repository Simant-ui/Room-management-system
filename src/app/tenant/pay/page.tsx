"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { TenantShell } from "@/components/TenantShell";
import { QrCode, Copy, CheckCircle2, AlertTriangle, ExternalLink } from "lucide-react";

interface BusinessOpt {
  _id: string;
  businessName: string;
  rentalsCount: number;
}

interface InvoiceOpt {
  _id: string;
  invoiceNumber: string;
  billingMonth: string;
  totalAmount: number;
  paidAmount: number;
  status: string;
  propertyId?: { name?: string };
  organizationId?: { name?: string };
  business?: { _id: string; businessName: string } | null;
}

interface PaymentOptions {
  invoice: {
    _id: string;
    invoiceNumber: string;
    billingMonth: string;
    outstandingAmount: number;
    totalAmount: number;
    paidAmount: number;
    status: string;
    property?: { name: string };
    organization?: { name: string };
    tenant?: { fullName: string; unitNumber: string };
  };
  fonepay: {
    enabled: boolean;
    mode: string;
    merchantName: string;
    bankName?: string;
    accountHolderName?: string;
    qrImageUrl?: string;
    paymentInstructions?: string;
  } | null;
}

const fmt = (n: number) => `NPR ${Number(n || 0).toLocaleString("en-NP", { maximumFractionDigits: 2 })}`;

export default function TenantPayRentPage() {
  const [businesses, setBusinesses] = useState<BusinessOpt[]>([]);
  const [businessId, setBusinessId] = useState("all");
  const [invoices, setInvoices] = useState<InvoiceOpt[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [options, setOptions] = useState<PaymentOptions | null>(null);
  const [email, setEmail] = useState("");
  const [amount, setAmount] = useState("");
  const [txRef, setTxRef] = useState("");
  const [notes, setNotes] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    fetch(`/api/tenant/rentals?businessId=${encodeURIComponent(businessId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        setBusinesses(d.businesses || []);
        setEmail(d.user?.email || "");
        const unpaid = (d.invoices || []).filter(
          (i: InvoiceOpt) => Math.max(0, i.totalAmount - i.paidAmount) > 0
        );
        setInvoices(unpaid);
        setSelectedId(unpaid[0]?._id || "");
        setOptions(null);
      })
      .catch(() => {});
  }, [businessId]);

  useEffect(() => {
    if (!selectedId) {
      setOptions(null);
      return;
    }
    setErr("");
    setMsg("");
    fetch(`/api/payments/invoice-options/${selectedId}`)
      .then(async (r) => {
        if (!r.ok) {
          setErr("Could not load payment details for this invoice.");
          return;
        }
        const json = (await r.json()) as PaymentOptions;
        setOptions(json);
        setAmount(String(json.invoice.outstandingAmount));
      })
      .catch(() => setErr("Network error loading QR."));
  }, [selectedId]);

  async function copyText(label: string, value: string) {
    await navigator.clipboard.writeText(value).catch(() => {});
    setCopied(label);
    setTimeout(() => setCopied(""), 2000);
  }

  async function submitProof(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId) return;
    setSubmitting(true);
    setErr("");
    setMsg("");
    try {
      const res = await fetch("/api/payments/static-proof", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId: selectedId,
          amount: Number(amount),
          transactionReference: txRef,
          notes,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Could not submit payment proof.");
        return;
      }
      setMsg("Payment proof submitted! Status: Pending Verification by the property owner.");
      setTxRef("");
      setNotes("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <TenantShell
      title="Pay Rent (Owner-Specific Fonepay QR)"
      subtitle="Each invoice automatically displays its own property owner's Fonepay QR."
      userEmail={email}
    >
      {/* Business & Invoice Selectors */}
      <div className="rounded-2xl bg-white border border-[#E2E8F0] p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#475569] mb-1">Workspace / Business</label>
          <select
            value={businessId}
            onChange={(e) => setBusinessId(e.target.value)}
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-sm font-medium"
          >
            <option value="all">All Businesses & Rentals</option>
            <option value="personal">Personal Rentals</option>
            {businesses.map((b) => (
              <option key={b._id} value={b._id}>{b.businessName} ({b.rentalsCount})</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#475569] mb-1">Select Unpaid Invoice</label>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            disabled={invoices.length === 0}
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-sm font-medium"
          >
            {invoices.length === 0 ? (
              <option value="">No unpaid invoices in this workspace</option>
            ) : (
              invoices.map((i) => (
                <option key={i._id} value={i._id}>
                  {i.invoiceNumber} • {i.propertyId?.name} ({fmt(Math.max(0, i.totalAmount - i.paidAmount))})
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {invoices.length === 0 ? (
        <div className="rounded-2xl bg-[#F0F9F7] border border-[#CCFBF1] p-10 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-[#0F766E] mx-auto" />
          <p className="font-bold text-[#101828]">All caught up!</p>
          <p className="text-sm text-[#475569]">There are no unpaid invoices under this workspace.</p>
        </div>
      ) : options ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Owner Fonepay QR Card */}
          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-[#0F766E] uppercase">Pay Direct to Owner</p>
                <h2 className="text-lg font-bold text-[#101828]">
                  {options.invoice.organization?.name || options.invoice.property?.name}
                </h2>
                <p className="text-xs text-[#64748B]">
                  {options.invoice.property?.name} • Unit {options.invoice.tenant?.unitNumber}
                </p>
              </div>
              <QrCode className="w-6 h-6 text-[#0F766E]" />
            </div>

            <div className="rounded-xl bg-[#F0F9F7] border border-[#CCFBF1] p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-[#475569]">Remaining Payable</p>
                <p className="text-2xl font-extrabold text-[#0F766E] tabular-nums">
                  {fmt(options.invoice.outstandingAmount)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => copyText("amount", String(options.invoice.outstandingAmount))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#CCFBF1] text-xs font-semibold text-[#0F766E]"
              >
                <Copy className="w-3.5 h-3.5" /> {copied === "amount" ? "Copied" : "Copy Amount"}
              </button>
            </div>

            {options.fonepay && options.fonepay.enabled && options.fonepay.qrImageUrl ? (
              <div className="space-y-3 text-center">
                <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 inline-block mx-auto">
                  <img
                    src={options.fonepay.qrImageUrl}
                    alt={`Fonepay QR for ${options.fonepay.merchantName}`}
                    className="w-56 h-56 object-contain mx-auto"
                  />
                </div>
                <div className="text-xs space-y-1 text-[#475569]">
                  <p className="font-bold text-sm text-[#101828]">{options.fonepay.merchantName}</p>
                  {options.fonepay.bankName && <p>Bank: {options.fonepay.bankName}</p>}
                  {options.fonepay.accountHolderName && <p>Account: {options.fonepay.accountHolderName}</p>}
                  {options.fonepay.paymentInstructions && (
                    <p className="text-[#64748B] pt-1">{options.fonepay.paymentInstructions}</p>
                  )}
                </div>
                <div className="flex justify-center gap-2">
                  <a
                    href={options.fonepay.qrImageUrl}
                    download
                    className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#334155]"
                  >
                    Download QR
                  </a>
                  <button
                    type="button"
                    onClick={() => copyText("inv", options.invoice.invoiceNumber)}
                    className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#334155]"
                  >
                    {copied === "inv" ? "Copied Ref!" : `Copy ${options.invoice.invoiceNumber}`}
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-2.5 text-xs text-amber-800">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  This property owner has not uploaded a Fonepay QR yet. Please contact{" "}
                  <strong>{options.invoice.organization?.name || "your landlord"}</strong> for bank payment details.
                </span>
              </div>
            )}

            <Link
              href={`/pay/${options.invoice._id}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:underline"
            >
              Open full payment page with screenshot upload <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Submit Payment Proof Form */}
          <form onSubmit={submitProof} className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4 h-fit">
            <h2 className="text-lg font-bold text-[#101828]">Submit Payment Confirmation</h2>
            <p className="text-xs text-[#64748B]">
              After scanning and paying in your banking app, enter the transaction reference below. Your invoice will be marked paid once the owner verifies the bank transaction.
            </p>
            {msg && <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">{msg}</div>}
            {err && <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">{err}</div>}
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">Amount Paid (NPR) *</label>
              <input type="number" required min={1} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">Bank / Fonepay Transaction Reference *</label>
              <input required placeholder="e.g., FP20261228XXXX" value={txRef} onChange={(e) => setTxRef(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">Notes (Optional)</label>
              <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Paid via eSewa / Mobile Banking..." className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold disabled:opacity-60"
            >
              {submitting ? "Submitting..." : "Submit for Owner Verification"}
            </button>
          </form>
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-10 text-center text-sm text-[#64748B]">
          Loading owner Fonepay QR...
        </div>
      )}
    </TenantShell>
  );
}
