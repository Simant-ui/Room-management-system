"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Home, FileText, CreditCard, Building2, LogOut, QrCode } from "lucide-react";

interface TenantPortalData {
  user: { name: string; email: string; role: string };
  rentals: Array<{
    _id: string;
    unitNumber: string;
    monthlyRent: number;
    securityDeposit: number;
    status: string;
    propertyId?: { name: string; address: string; city: string };
    organizationId?: { name: string };
  }>;
  invoices: Array<{
    _id: string;
    invoiceNumber: string;
    billingMonth: string;
    totalAmount: number;
    paidAmount: number;
    status: string;
    propertyId?: { name: string };
  }>;
  summary: {
    totalRentals: number;
    totalMonthlyRent: number;
    totalOutstanding: number;
    totalDeposits: number;
  };
}

export default function TenantPortalPage() {
  const [data, setData] = useState<TenantPortalData | null>(null);
  const [authError, setAuthError] = useState(false);

  useEffect(() => {
    fetch("/api/tenant/rentals")
      .then(async (r) => {
        if (r.status === 401) {
          setAuthError(true);
          return;
        }
        if (r.ok) setData(await r.json());
      })
      .catch(() => {});
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  if (authError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="rounded-xl border bg-card p-8 max-w-md text-center shadow-sm">
          <Building2 className="w-10 h-10 text-primary mx-auto mb-3" />
          <h1 className="text-xl font-bold mb-2">Tenant Portal</h1>
          <p className="text-sm text-muted-foreground mb-6">
            Sign in to view all your rentals across property owners, invoices, receipts, and Fonepay QR payment pages.
          </p>
          <Link href="/login" className="px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">
            Tenant Sign In
          </Link>
        </div>
      </div>
    );
  }

  if (!data) return <div className="p-10 text-center text-muted-foreground">Loading your rentals...</div>;

  return (
    <div className="min-h-screen pb-20 bg-background">
      <header className="bg-[#0F172A] text-white px-5 h-16 flex items-center justify-between sticky top-0 z-20">
        <div>
          <p className="font-bold text-base">RentSathi Tenant Portal</p>
          <p className="text-[11px] text-slate-400">{data.user.name} ({data.user.email})</p>
        </div>
        <button onClick={logout} className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-[#0F766E]">
          <LogOut className="w-3.5 h-3.5" /> Logout
        </button>
      </header>

      <main className="max-w-3xl mx-auto p-5 space-y-6">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border bg-card p-4 shadow-sm">
            <p className="text-xs text-muted-foreground">Active Rentals</p>
            <p className="text-2xl font-bold">{data.summary.totalRentals}</p>
          </div>
          <div className="rounded-xl border bg-card p-4 shadow-sm">
            <p className="text-xs text-muted-foreground">Total Outstanding</p>
            <p className="text-2xl font-bold text-[#DC2626] tabular-nums">NPR {data.summary.totalOutstanding.toLocaleString()}</p>
          </div>
        </div>

        <section className="space-y-3">
          <h2 className="font-semibold text-base">My Rentals</h2>
          {data.rentals.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-card p-6 text-center text-sm text-muted-foreground">
              No rentals linked to <strong>{data.user.email}</strong> yet. Ask your property owner to add your email to your tenant profile.
            </div>
          ) : (
            data.rentals.map((r) => (
              <div key={r._id} className="rounded-xl border bg-card p-4 shadow-sm flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm">{r.propertyId?.name} — Unit {r.unitNumber}</p>
                  <p className="text-xs text-muted-foreground">Owner: {r.organizationId?.name} • {r.propertyId?.city}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-sm text-primary tabular-nums">NPR {r.monthlyRent.toLocaleString()}/mo</p>
                  <p className="text-[11px] text-muted-foreground">Dep: NPR {r.securityDeposit.toLocaleString()}</p>
                </div>
              </div>
            ))
          )}
        </section>

        <section className="space-y-3">
          <h2 className="font-semibold text-base">My Bills & Invoices</h2>
          {data.invoices.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-card p-6 text-center text-sm text-muted-foreground">
              No invoices issued yet.
            </div>
          ) : (
            data.invoices.map((inv) => {
              const due = Math.max(0, inv.totalAmount - inv.paidAmount);
              return (
                <div key={inv._id} className="rounded-xl border bg-card p-4 shadow-sm flex items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-muted-foreground">{inv.invoiceNumber} • {inv.billingMonth}</p>
                    <p className="font-semibold text-sm">{inv.propertyId?.name}</p>
                    <p className="text-xs text-muted-foreground">Due: NPR {due.toLocaleString()} ({inv.status})</p>
                  </div>
                  <Link
                    href={`/pay/${inv._id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold shrink-0"
                  >
                    <QrCode className="w-3.5 h-3.5" /> Pay Rent
                  </Link>
                </div>
              );
            })
          )}
        </section>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 bg-card border-t h-14 flex items-center justify-around text-[11px] font-medium z-20">
        <Link href="/tenant" className="flex flex-col items-center text-primary"><Home className="w-4 h-4 mb-0.5" /> Home</Link>
        <Link href="/tenant" className="flex flex-col items-center text-muted-foreground"><FileText className="w-4 h-4 mb-0.5" /> Bills</Link>
        <Link href="/marketplace" className="flex flex-col items-center text-muted-foreground"><CreditCard className="w-4 h-4 mb-0.5" /> Rentals</Link>
        <Link href="/help" className="flex flex-col items-center text-muted-foreground"><Building2 className="w-4 h-4 mb-0.5" /> Help</Link>
      </nav>
    </div>
  );
}
