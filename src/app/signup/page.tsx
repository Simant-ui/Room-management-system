"use client";

import { useState } from "react";
import Link from "next/link";
import { Building2, Users, ArrowRight } from "lucide-react";

export default function SignupSelectorPage() {
  const [selected, setSelected] = useState<"NONE" | "TENANT">("NONE");

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8FAFC]">
      <div className="w-full max-w-2xl space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2.5 font-bold text-2xl text-[#0F172A]">
            <span className="w-9 h-9 rounded-xl bg-[#0F766E] flex items-center justify-center">
              <Building2 className="w-5 h-5 text-white" />
            </span>
            RentSathi
          </Link>
          <h1 className="text-2xl md:text-3xl font-bold text-[#101828] pt-2">Get Started with RentSathi</h1>
          <p className="text-sm text-[#64748B]">Select your account type below.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm flex flex-col justify-between space-y-5 hover:border-[#0F766E] transition-colors">
            <div className="space-y-3">
              <span className="w-12 h-12 rounded-xl bg-[#F0F9F7] flex items-center justify-center text-[#0F766E]">
                <Building2 className="w-6 h-6" />
              </span>
              <h2 className="text-xl font-bold text-[#101828]">Property Owner</h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                Apply for a Property Owner account to manage your properties, tenants, billing, and payments.
              </p>
            </div>
            <Link
              href="/owner/signup"
              className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold transition-colors"
            >
              Register as Property Owner <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm flex flex-col justify-between space-y-5 hover:border-[#0F766E] transition-colors">
            <div className="space-y-3">
              <span className="w-12 h-12 rounded-xl bg-[#F0F9F7] flex items-center justify-center text-[#0F766E]">
                <Users className="w-6 h-6" />
              </span>
              <h2 className="text-xl font-bold text-[#101828]">Tenant</h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                Access your assigned rental, invoices, receipts, and payment history.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelected("TENANT")}
              className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC] text-sm font-semibold transition-colors"
            >
              I am a Tenant
            </button>
          </div>
        </div>

        {selected === "TENANT" && (
          <div className="rounded-2xl border border-[#CCFBF1] bg-[#F0F9F7] p-6 text-center space-y-3">
            <p className="text-sm font-medium text-[#115E59]">
              Your property owner creates your tenant account. Please contact your landlord to receive your login credentials.
            </p>
            <Link
              href="/tenant/login"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F766E] text-white text-sm font-semibold hover:bg-[#115E59]"
            >
              Continue to Tenant Login <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        <p className="text-center text-sm text-[#64748B]">
          Already have an account?{" "}
          <Link href="/login" className="text-[#0F766E] font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
