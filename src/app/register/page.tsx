"use client";

import { useState } from "react";
import Link from "next/link";
import { Building2, Users, MailCheck, CheckCircle2 } from "lucide-react";

export default function RegisterPage() {
  const [accountType, setAccountType] = useState<"OWNER" | "TENANT">("OWNER");
  const [step, setStep] = useState<"FORM" | "OTP" | "SUBMITTED">("FORM");
  const [otp, setOtp] = useState("");
  const [otpVerified, setOtpVerified] = useState(false);
  const [appNumber, setAppNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    province: "Bagmati",
    district: "Kathmandu",
    municipality: "",
    address: "",
    businessName: "",
    businessType: "INDIVIDUAL",
    panNumber: "",
    propertyName: "",
    propertyType: "APARTMENT",
    estimatedUnits: 4,
    registrationCode: "",
  });

  async function sendOtp() {
    setErr("");
    setMsg("");
    if (!form.fullName || !form.email || !form.phone || !form.address || !form.businessName) {
      setErr("Please fill in all required fields first.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Failed to send OTP.");
        return;
      }
      setMsg("6-digit verification code sent to your email!");
      setStep("OTP");
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp() {
    setErr("");
    setMsg("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email, otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Invalid verification code.");
        return;
      }
      setOtpVerified(true);
      setMsg("Email verified successfully. Click Submit Application below.");
    } finally {
      setBusy(false);
    }
  }

  async function submitApplication() {
    setErr("");
    setMsg("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Could not submit application.");
        return;
      }
      setAppNumber(data.applicationNumber || "");
      setStep("SUBMITTED");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <div className="w-full max-w-2xl rounded-xl border bg-card p-8 shadow-sm space-y-6">
        <Link href="/" className="flex items-center gap-2.5 font-bold text-xl text-foreground">
          <span className="w-8 h-8 rounded-lg bg-[#0F766E] flex items-center justify-center">
            <Building2 className="w-4 h-4 text-white" />
          </span>
          RentSathi Registration
        </Link>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setAccountType("OWNER")}
            className={`p-3 rounded-xl border text-left transition-colors ${
              accountType === "OWNER" ? "border-[#0F766E] bg-accent/50" : "hover:bg-muted"
            }`}
          >
            <Building2 className="w-5 h-5 text-[#0F766E] mb-1" />
            <p className="font-semibold text-sm">Register as Property Owner</p>
            <p className="text-[11px] text-muted-foreground">Requires email OTP & Admin approval</p>
          </button>
          <button
            type="button"
            onClick={() => setAccountType("TENANT")}
            className={`p-3 rounded-xl border text-left transition-colors ${
              accountType === "TENANT" ? "border-[#0F766E] bg-accent/50" : "hover:bg-muted"
            }`}
          >
            <Users className="w-5 h-5 text-[#0F766E] mb-1" />
            <p className="font-semibold text-sm">Tenant Account</p>
            <p className="text-[11px] text-muted-foreground">Created by your property owner</p>
          </button>
        </div>

        {accountType === "TENANT" ? (
          <div className="rounded-xl border bg-muted/40 p-6 space-y-4 text-center">
            <Users className="w-10 h-10 text-[#0F766E] mx-auto" />
            <h2 className="font-bold text-lg">Tenant Accounts Are Owner-Created</h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Tenant accounts are created by your property owner. Please contact your landlord to receive your login credentials.
            </p>
            <Link href="/login" className="inline-block px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">
              Go to Tenant Login
            </Link>
          </div>
        ) : step === "SUBMITTED" ? (
          <div className="rounded-xl border border-green-200 bg-green-50 p-6 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-[#16A34A] mx-auto" />
            <h2 className="font-bold text-xl text-green-900">Application Submitted!</h2>
            <p className="text-sm text-green-800">
              Application Reference: <strong className="font-mono">{appNumber}</strong>
            </p>
            <p className="text-sm text-green-800 max-w-lg mx-auto">
              Your registration application has been submitted successfully. Our administration team will review your information. You will receive an email once your application is approved.
            </p>
            <Link href="/login" className="inline-block mt-2 px-5 py-2 rounded-lg bg-[#0F766E] text-white text-sm font-semibold">
              Back to Login
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {msg && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-800">{msg}</div>}
            {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{err}</div>}

            {step === "FORM" ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Full Name *</label>
                    <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm bg-background" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Email Address *</label>
                    <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm bg-background" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Mobile Number *</label>
                    <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="98XXXXXXXX" className="w-full rounded-lg border px-3 py-2 text-sm bg-background" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Business / Organization Name *</label>
                    <input required value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm bg-background" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Address *</label>
                    <input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Baneshwor, Kathmandu" className="w-full rounded-lg border px-3 py-2 text-sm bg-background" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Estimated Rental Units</label>
                    <input type="number" min={1} value={form.estimatedUnits} onChange={(e) => setForm({ ...form, estimatedUnits: Number(e.target.value) })} className="w-full rounded-lg border px-3 py-2 text-sm bg-background" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold mb-1">Registration Code (optional, from Admin)</label>
                    <input value={form.registrationCode} onChange={(e) => setForm({ ...form, registrationCode: e.target.value })} placeholder="RS-XXXX-XXXX-XXXX" className="w-full rounded-lg border px-3 py-2 text-sm bg-background font-mono uppercase" />
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void sendOtp()}
                  className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-60"
                >
                  {busy ? "Sending OTP..." : "Verify Email with OTP →"}
                </button>
              </>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-[#0F766E] font-semibold">
                  <MailCheck className="w-5 h-5" /> Verify Your Email ({form.email})
                </div>
                {!otpVerified ? (
                  <>
                    <input
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                      placeholder="Enter 6-digit OTP"
                      className="w-full text-center tracking-[0.4em] font-mono text-2xl rounded-lg border px-4 py-3 bg-background"
                    />
                    <div className="flex gap-2">
                      <button type="button" disabled={busy || otp.length !== 6} onClick={() => void verifyOtp()} className="flex-1 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-60">
                        Verify OTP
                      </button>
                      <button type="button" disabled={busy} onClick={() => void sendOtp()} className="px-4 py-2.5 rounded-lg border text-sm">
                        Resend
                      </button>
                    </div>
                  </>
                ) : (
                  <button type="button" disabled={busy} onClick={() => void submitApplication()} className="w-full py-2.5 rounded-lg bg-[#16A34A] text-white text-sm font-semibold disabled:opacity-60">
                    {busy ? "Submitting..." : "Submit Application for Admin Approval"}
                  </button>
                )}
                <button type="button" onClick={() => setStep("FORM")} className="text-xs text-muted-foreground hover:underline">
                  ← Change email or details
                </button>
              </div>
            )}
          </div>
        )}

        <p className="text-center text-sm text-muted-foreground">
          Already approved?{" "}
          <Link href="/login" className="text-primary font-medium hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
