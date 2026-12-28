"use client";

import { useState } from "react";
import { LayoutDashboard, FileText, QrCode, TrendingUp, Smartphone, CheckCircle2 } from "lucide-react";

const TABS = [
  {
    id: "dashboard",
    label: "Owner Dashboard",
    icon: LayoutDashboard,
    title: "See Your Entire Rental Business at a Glance",
    desc: "Monitor occupied and vacant rooms, expected monthly rent, collections, pending verifications, and expenses from one clean workspace.",
    bullets: ["Property-wise & consolidated overview", "Instant occupancy & collection tracking", "One-click quick actions"],
    stats: [
      { label: "Sample Monthly Income", value: "NPR 4,85,000" },
      { label: "Sample Occupancy", value: "92%" },
      { label: "Sample Active Tenants", value: "24" },
    ],
  },
  {
    id: "invoices",
    label: "Rent Invoices",
    icon: FileText,
    title: "Professional Itemized Invoices in Seconds",
    desc: "Automatically calculate monthly rent, electricity units, water, internet, parking, discounts, and generate printable A4 PDF invoices.",
    bullets: ["Live electricity meter calculations", "Previous balances shown separately", "Downloadable PDF receipts"],
    stats: [
      { label: "Sample Rent", value: "NPR 18,000" },
      { label: "Sample Electricity (45 u)", value: "NPR 540" },
      { label: "Sample Total Payable", value: "NPR 18,540" },
    ],
  },
  {
    id: "fonepay",
    label: "Fonepay Payments",
    icon: QrCode,
    title: "Direct Payment Into Your Bank Account",
    desc: "Upload your own Fonepay QR code for each property. Tenants scan, pay, and submit proof — you verify and approve with one click.",
    bullets: ["Property-specific QR support", "Manual bank verification for static QR", "Partial & full payment tracking"],
    stats: [
      { label: "Sample Settlement", value: "Direct to Owner" },
      { label: "Sample Verification", value: "Owner Approved" },
      { label: "Sample Receipt", value: "Auto Generated" },
    ],
  },
  {
    id: "accounting",
    label: "Financial Reports",
    icon: TrendingUp,
    title: "Know Exactly How Your Properties Perform",
    desc: "Automatically organize rental income, expenses, security deposits, and cash flow with accurate property-wise financial statements.",
    bullets: ["Organized income & expense tracking", "Security deposits kept separate", "Clear profit & loss visibility"],
    stats: [
      { label: "Sample Collected", value: "NPR 4,40,000" },
      { label: "Sample Expenses", value: "NPR 62,500" },
      { label: "Sample Net Income", value: "NPR 3,77,500" },
    ],
  },
  {
    id: "tenant",
    label: "Tenant Portal",
    icon: Smartphone,
    title: "A Smooth Mobile Experience for Tenants",
    desc: "Tenants sign in to view bills, scan your Fonepay QR, upload payment proofs, download receipts, and submit maintenance requests.",
    bullets: ["Multiple rentals under one login", "Instant bill & receipt access", "Simple maintenance reporting"],
    stats: [
      { label: "Sample Room", value: "Unit 204" },
      { label: "Sample Status", value: "Paid" },
      { label: "Sample Deposit", value: "NPR 20,000" },
    ],
  },
];

export function ProductTour() {
  const [activeId, setActiveId] = useState("dashboard");
  const current = TABS.find((t) => t.id === activeId) ?? TABS[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-center gap-2">
        {TABS.map((tab) => {
          const active = tab.id === activeId;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveId(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                active
                  ? "bg-[#0F766E] text-white shadow-sm"
                  : "bg-white border border-[#E2E8F0] text-[#475569] hover:border-[#14B8A6] hover:text-[#0F766E]"
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 md:p-10 shadow-sm grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        <div className="space-y-4">
          <span className="inline-block px-3 py-1 rounded-full bg-[#CCFBF1] text-[#115E59] text-xs font-semibold">
            Interactive Preview • Sample Data
          </span>
          <h3 className="text-2xl md:text-3xl font-bold text-[#101828] tracking-tight">
            {current.title}
          </h3>
          <p className="text-[#475569] leading-relaxed">{current.desc}</p>
          <ul className="space-y-2.5 pt-2">
            {current.bullets.map((b) => (
              <li key={b} className="flex items-center gap-2.5 text-sm font-medium text-[#101828]">
                <CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#DC2626]/70" />
              <span className="w-3 h-3 rounded-full bg-[#F59E0B]/70" />
              <span className="w-3 h-3 rounded-full bg-[#16A34A]/70" />
            </div>
            <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
              {current.label} (Demo View)
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {current.stats.map((s) => (
              <div key={s.label} className="rounded-xl bg-white border border-[#E2E8F0] p-4 shadow-sm">
                <p className="text-[11px] text-[#64748B] font-medium">{s.label}</p>
                <p className="text-lg font-bold text-[#0F172A] mt-1 tabular-nums">{s.value}</p>
              </div>
            ))}
          </div>
          <div className="h-24 rounded-xl bg-white border border-[#E2E8F0] p-4 flex items-end gap-2">
            {[45, 62, 54, 78, 69, 88, 95].map((h, i) => (
              <div
                key={i}
                className="flex-1 rounded-t-md bg-gradient-to-t from-[#0F766E] to-[#14B8A6] transition-all duration-300"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
