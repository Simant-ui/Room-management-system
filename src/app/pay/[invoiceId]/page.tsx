"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { FonepayQrPayment } from "@/components/FonepayQrPayment";

interface PaymentOptions {
  invoice: {
    _id: string;
    invoiceNumber: string;
    billingMonth: string;
    rentAmount: number;
    electricityAmount: number;
    waterAmount: number;
    maintenanceAmount: number;
    previousBalance: number;
    totalAmount: number;
    paidAmount: number;
    outstandingAmount: number;
    status: string;
    tenant?: { fullName: string; unitNumber: string };
    property?: { name: string; address: string };
  };
  fonepay: {
    enabled: boolean;
    mode: "STATIC_QR" | "DYNAMIC_QR";
    merchantName: string;
    bankName?: string;
    accountHolderName?: string;
    qrImageUrl?: string;
    paymentInstructions?: string;
    dynamicAvailable: boolean;
  } | null;
}

export default function TenantPayInvoicePage() {
  const params = useParams<{ invoiceId: string }>();
  const [data, setData] = useState<PaymentOptions | null>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [txRef, setTxRef] = useState("");
  const [amount, setAmount] = useState("");
  const [screenshotAssetId, setScreenshotAssetId] = useState("");

  useEffect(() => {
    fetch(`/api/payments/invoice-options/${params.invoiceId}`)
      .then(async (r) => {
        if (!r.ok) {
          setErr("Unable to load invoice payment options.");
          return;
        }
        const json = (await r.json()) as PaymentOptions;
        setData(json);
        setAmount(String(json.invoice.outstandingAmount));
      })
      .catch(() => setErr("Network error."));
  }, [params.invoiceId]);

  async function uploadProof(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("category", "private/payment-proofs");
    const res = await fetch("/api/files/upload", { method: "POST", body: fd });
    const json = await res.json();
    if (res.ok) setScreenshotAssetId(json.asset?._id || "");
  }

  async function submitStaticProof(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    const res = await fetch("/api/payments/static-proof", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        invoiceId: params.invoiceId,
        amount: Number(amount),
        transactionReference: txRef,
        screenshotAssetId: screenshotAssetId || undefined,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setErr(json.error || "Failed to submit payment proof.");
      return;
    }
    setMsg("Payment proof submitted! Status: Pending Verification by the property owner.");
    setTxRef("");
  }

  if (err && !data) return <div className="p-8 text-center text-red-600">{err}</div>;
  if (!data) return <div className="p-8 text-center text-muted-foreground">Loading invoice...</div>;

  const { invoice, fonepay } = data;

  return (
    <div className="min-h-screen max-w-2xl mx-auto p-6 space-y-6">
      <div className="rounded-xl border bg-card p-6 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">{invoice.property?.name}</h1>
            <p className="text-sm text-muted-foreground">
              {invoice.tenant?.fullName} • Unit {invoice.tenant?.unitNumber}
            </p>
          </div>
          <span className="px-2.5 py-1 rounded bg-accent text-accent-foreground text-xs font-semibold">
            {invoice.status}
          </span>
        </div>
        <div className="border-t pt-3 space-y-1 text-sm">
          <div className="flex justify-between"><span>Invoice</span><span className="font-mono">{invoice.invoiceNumber}</span></div>
          <div className="flex justify-between"><span>Monthly Rent</span><span>NPR {invoice.rentAmount.toFixed(2)}</span></div>
          <div className="flex justify-between"><span>Electricity</span><span>NPR {invoice.electricityAmount.toFixed(2)}</span></div>
          <div className="flex justify-between"><span>Water</span><span>NPR {invoice.waterAmount.toFixed(2)}</span></div>
          <div className="flex justify-between"><span>Maintenance</span><span>NPR {invoice.maintenanceAmount.toFixed(2)}</span></div>
          <div className="flex justify-between"><span>Previous Balance</span><span>NPR {invoice.previousBalance.toFixed(2)}</span></div>
          <div className="flex justify-between font-bold text-base border-t pt-2">
            <span>Total Payable</span>
            <span className="text-primary">NPR {invoice.outstandingAmount.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {msg && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{msg}</div>}
      {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      {fonepay?.dynamicAvailable && (
        <FonepayQrPayment invoiceId={invoice._id} amount={invoice.outstandingAmount} />
      )}

      {fonepay && (
        <div className="rounded-xl border bg-card p-6 space-y-4">
          <div>
            <h2 className="font-semibold text-lg">Pay via {fonepay.merchantName}</h2>
            <p className="text-sm text-muted-foreground">{fonepay.bankName} • {fonepay.accountHolderName}</p>
            {fonepay.paymentInstructions && (
              <p className="text-sm mt-2 text-muted-foreground">{fonepay.paymentInstructions}</p>
            )}
          </div>

          {fonepay.qrImageUrl && (
            <div className="flex justify-center p-4 bg-white rounded-lg border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={fonepay.qrImageUrl} alt="Owner Fonepay QR" className="max-w-[260px] w-full rounded" />
            </div>
          )}

          <form onSubmit={submitStaticProof} className="space-y-3 border-t pt-4">
            <h3 className="font-medium text-sm">Already paid? Submit proof for owner verification</h3>
            <input
              type="number"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount paid (NPR)"
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
            <input
              required
              value={txRef}
              onChange={(e) => setTxRef(e.target.value)}
              placeholder="Transaction Reference / Trace ID"
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
            <input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" onChange={uploadProof} className="text-sm" />
            <button type="submit" className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">
              Submit Payment Proof
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
