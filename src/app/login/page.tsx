import Link from "next/link";
import { Building2, Users, ArrowRight } from "lucide-react";

export default function LoginSelectorPage() {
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
          <h1 className="text-2xl md:text-3xl font-bold text-[#101828] pt-2">Sign in to RentSathi</h1>
          <p className="text-sm text-[#64748B]">Choose your account type to continue.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm flex flex-col justify-between space-y-5 hover:border-[#0F766E] transition-colors">
            <div className="space-y-3">
              <span className="w-12 h-12 rounded-xl bg-[#F0F9F7] flex items-center justify-center text-[#0F766E]">
                <Building2 className="w-6 h-6" />
              </span>
              <h2 className="text-xl font-bold text-[#101828]">Property Owner</h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                Manage properties, tenants, rent collection, invoices, and financial records.
              </p>
            </div>
            <Link
              href="/owner/login"
              className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold transition-colors"
            >
              Login as Property Owner <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm flex flex-col justify-between space-y-5 hover:border-[#0F766E] transition-colors">
            <div className="space-y-3">
              <span className="w-12 h-12 rounded-xl bg-[#F0F9F7] flex items-center justify-center text-[#0F766E]">
                <Users className="w-6 h-6" />
              </span>
              <h2 className="text-xl font-bold text-[#101828]">Tenant</h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                View rental bills, pay rent, download receipts, and manage your rental account.
              </p>
            </div>
            <Link
              href="/tenant/login"
              className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl border border-[#0F766E] text-[#0F766E] hover:bg-[#F0F9F7] text-sm font-semibold transition-colors"
            >
              Login as Tenant <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <p className="text-center text-sm text-[#64748B]">
          New Property Owner?{" "}
          <Link href="/signup" className="text-[#0F766E] font-semibold hover:underline">
            Get Started
          </Link>{" "}
          •{" "}
          <Link href="/" className="hover:underline">
            Back to Homepage
          </Link>
        </p>
      </div>
    </div>
  );
}
