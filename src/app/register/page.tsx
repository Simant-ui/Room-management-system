"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Building2, Users } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [accountType, setAccountType] = useState<"OWNER" | "TENANT">("OWNER");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    businessName: "",
    estimatedUnits: 4,
  });

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setErr("");

    if (!form.fullName.trim() || !form.email.trim() || !form.phone.trim() || !form.address.trim() || !form.businessName.trim()) {
      setErr("Please fill in all required fields.");
      return;
    }
    if (!acceptTerms || !acceptPrivacy) {
      setErr("Please accept the Terms and Conditions and Privacy Policy to continue.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email.trim().toLowerCase() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Unable to send verification email. Please try again.");
        return;
      }

      sessionStorage.setItem(
        "rentsathi_pending_registration",
        JSON.stringify({
          fullName: form.fullName.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          businessName: form.businessName.trim(),
          estimatedUnits: Number(form.estimatedUnits || 1),
          otpSentAt: Date.now(),
        })
      );

      router.push("/verify-email");
    } catch {
      setErr("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8FAFC]">
      <div className="w-full max-w-2xl rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-sm space-y-6">
        <Link href="/" className="flex items-center gap-2.5 font-bold text-xl text-[#101828]">
          <span className="w-9 h-9 rounded-xl bg-[#0F766E] flex items-center justify-center">
            <Building2 className="w-5 h-5 text-white" />
          </span>
          RentSathi Registration
        </Link>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setAccountType("OWNER")}
            className={`p-3.5 rounded-xl border-2 text-left transition-colors ${
              accountType === "OWNER" ? "border-[#0F766E] bg-[#F0F9F7]" : "border-[#E2E8F0] hover:bg-[#F8FAFC]"
            }`}
          >
            <Building2 className="w-5 h-5 text-[#0F766E] mb-1" />
            <p className="font-bold text-sm text-[#101828]">Register as Property Owner</p>
            <p className="text-[11px] text-[#64748B]">Verify email via OTP & submit for approval</p>
          </button>
          <button
            type="button"
            onClick={() => setAccountType("TENANT")}
            className={`p-3.5 rounded-xl border-2 text-left transition-colors ${
              accountType === "TENANT" ? "border-[#0F766E] bg-[#F0F9F7]" : "border-[#E2E8F0] hover:bg-[#F8FAFC]"
            }`}
          >
            <Users className="w-5 h-5 text-[#0F766E] mb-1" />
            <p className="font-bold text-sm text-[#101828]">Tenant Account</p>
            <p className="text-[11px] text-[#64748B]">Created by your property owner</p>
          </button>
        </div>

        {accountType === "TENANT" ? (
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 space-y-4 text-center">
            <Users className="w-10 h-10 text-[#0F766E] mx-auto" />
            <h2 className="font-bold text-lg text-[#101828]">Tenant Accounts Are Owner-Created</h2>
            <p className="text-sm text-[#64748B] max-w-md mx-auto">
              Tenant accounts are created by your property owner. Please contact your landlord to receive your login credentials.
            </p>
            <Link href="/tenant/login" className="inline-block px-5 py-2.5 rounded-xl bg-[#0F766E] text-white text-sm font-semibold">
              Go to Tenant Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSendOtp} className="space-y-4">
            {err && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {err}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">Full Name *</label>
                <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Ram Bahadur Thapa" className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">Email Address *</label>
                <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="owner@example.com" className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">Mobile Number *</label>
                <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="98XXXXXXXX" className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">Business / Organization Name *</label>
                <input required value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} placeholder="Sunrise Apartments" className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">Address *</label>
                <input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="New Baneshwor, Kathmandu" className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">Estimated Rental Units</label>
                <input type="number" min={1} value={form.estimatedUnits} onChange={(e) => setForm({ ...form, estimatedUnits: Number(e.target.value) })} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]" />
              </div>
            </div>

            <div className="space-y-2 pt-1 text-xs text-[#475569]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} />
                I accept the <span className="font-semibold text-[#0F766E]">Terms and Conditions</span>.
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={acceptPrivacy} onChange={(e) => setAcceptPrivacy(e.target.checked)} />
                I accept the <span className="font-semibold text-[#0F766E]">Privacy Policy</span>.
              </label>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {busy ? "Sending Verification Code..." : "Verify Email with OTP"}
            </button>
          </form>
        )}

        <p className="text-center text-sm text-[#64748B]">
          Already approved?{" "}
          <Link href="/owner/login" className="text-[#0F766E] font-semibold hover:underline">
            Sign in as Property Owner
          </Link>
        </p>
      </div>
    </div>
  );
}
