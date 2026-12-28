"use client";

import { useState } from "react";
import Link from "next/link";
import { Calculator, ArrowRight } from "lucide-react";

const fmt = (n: number) => `NPR ${n.toLocaleString("en-NP", { maximumFractionDigits: 2 })}`;

export function RentCalculator() {
  const [rent, setRent] = useState(15000);
  const [prevReading, setPrevReading] = useState(120);
  const [currReading, setCurrReading] = useState(165);
  const [rate, setRate] = useState(12);
  const [water, setWater] = useState(500);
  const [internet, setInternet] = useState(1000);
  const [garbage, setGarbage] = useState(300);
  const [parking, setParking] = useState(0);
  const [discount, setDiscount] = useState(0);

  const invalidReading = currReading < prevReading;
  const units = invalidReading ? 0 : Math.max(0, currReading - prevReading);
  const electricity = Number((units * Math.max(0, rate)).toFixed(2));
  const extras = Math.max(0, water) + Math.max(0, internet) + Math.max(0, garbage) + Math.max(0, parking);
  const total = Math.max(0, Number((Math.max(0, rent) + electricity + extras - Math.max(0, discount)).toFixed(2)));

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-5">
      <div className="lg:col-span-3 p-6 md:p-8 space-y-5">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-lg bg-[#CCFBF1] flex items-center justify-center text-[#0F766E]">
            <Calculator className="w-5 h-5" />
          </span>
          <div>
            <h3 className="font-bold text-lg text-[#101828]">Interactive Rent & Utility Calculator</h3>
            <p className="text-xs text-[#64748B]">Demonstration only — values are not saved as an invoice.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">Monthly Rent (NPR)</label>
            <input type="number" min={0} value={rent} onChange={(e) => setRent(Number(e.target.value))} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F766E]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">Electricity Rate / Unit (NPR)</label>
            <input type="number" min={0} step="0.5" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F766E]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">Previous Meter Reading</label>
            <input type="number" min={0} value={prevReading} onChange={(e) => setPrevReading(Number(e.target.value))} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F766E]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">Current Meter Reading</label>
            <input type="number" min={0} value={currReading} onChange={(e) => setCurrReading(Number(e.target.value))} className={`w-full rounded-lg border px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 ${invalidReading ? "border-[#DC2626] focus:ring-[#DC2626]" : "border-[#E2E8F0] focus:ring-[#0F766E]"}`} />
            {invalidReading && <p className="text-[11px] text-[#DC2626] mt-1">Current reading cannot be less than previous reading.</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">Water Charge (NPR)</label>
            <input type="number" min={0} value={water} onChange={(e) => setWater(Number(e.target.value))} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F766E]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">Internet Charge (NPR)</label>
            <input type="number" min={0} value={internet} onChange={(e) => setInternet(Number(e.target.value))} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F766E]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">Garbage Charge (NPR)</label>
            <input type="number" min={0} value={garbage} onChange={(e) => setGarbage(Number(e.target.value))} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F766E]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">Discount (NPR)</label>
            <input type="number" min={0} value={discount} onChange={(e) => setDiscount(Number(e.target.value))} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F766E]" />
          </div>
        </div>
      </div>

      <div className="lg:col-span-2 bg-[#F0F9F7] border-t lg:border-t-0 lg:border-l border-[#CCFBF1] text-[#101828] p-6 md:p-8 flex flex-col justify-between space-y-6">
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">Estimated Monthly Bill</p>
          <p className="text-4xl font-bold tabular-nums text-[#0F766E]">{fmt(total)}</p>

          <div className="space-y-2.5 pt-4 border-t border-[#CCFBF1] text-sm">
            <div className="flex justify-between text-[#475569]">
              <span>Monthly Rent</span>
              <span className="tabular-nums font-semibold text-[#101828]">{fmt(rent)}</span>
            </div>
            <div className="flex justify-between text-[#475569]">
              <span>Electricity ({units} units)</span>
              <span className="tabular-nums font-semibold text-[#101828]">{fmt(electricity)}</span>
            </div>
            <div className="flex justify-between text-[#475569]">
              <span>Utilities & Extras</span>
              <span className="tabular-nums font-semibold text-[#101828]">{fmt(extras)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-[#0F766E] font-medium">
                <span>Discount</span>
                <span className="tabular-nums">- {fmt(discount)}</span>
              </div>
            )}
          </div>
        </div>

        <Link
          href="/register"
          className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold transition-colors"
        >
          Start Managing Your Rentals <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
