"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Building2, MailCheck, ArrowLeft } from "lucide-react";

interface PendingReg {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  businessName: string;
  estimatedUnits: number;
  otpSentAt: number;
}

function maskEmail(email: string) {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  const shown = local.slice(0, Math.min(2, local.length));
  return `${shown}${"•".repeat(Math.max(2, local.length - 2))}@${domain}`;
}

export default function VerifyEmailPage() {
  const router = useRouter();
  const [pending, setPending] = useState<PendingReg | null>(null);
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [resendCooldown, setResendCooldown] = useState(60);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("rentsathi_pending_registration");
      if (!raw) return;
      const data = JSON.parse(raw) as PendingReg;
      setPending(data);
      const elapsed = Math.floor((Date.now() - (data.otpSentAt || Date.now())) / 1000);
      setSecondsLeft(Math.max(0, 300 - elapsed));
      setResendCooldown(Math.max(0, 60 - elapsed));
    } catch {}
  }, []);

  useEffect(() => {
    const t = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
      setResendCooldown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  function updateDigit(idx: number, value: string) {
    const clean = value.replace(/\D/g, "");
    if (!clean) {
      setDigits((prev) => {
        const next = [...prev];
        next[idx] = "";
        return next;
      });
      return;
    }
    if (clean.length === 6) {
      setDigits(clean.split(""));
      inputsRef.current[5]?.focus();
      return;
    }
    setDigits((prev) => {
      const next = [...prev];
      next[idx] = clean[0];
      return next;
    });
    if (idx < 5) inputsRef.current[idx + 1]?.focus();
  }

  function handleKeyDown(idx: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[idx] && idx > 0) {
      inputsRef.current[idx - 1]?.focus();
    }
  }

  async function handleResend() {
    if (!pending || resendCooldown > 0) return;
    setErr("");
    setMsg("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: pending.email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Could not resend verification code.");
        return;
      }
      const updated = { ...pending, otpSentAt: Date.now() };
      setPending(updated);
      sessionStorage.setItem("rentsathi_pending_registration", JSON.stringify(updated));
      setSecondsLeft(300);
      setResendCooldown(60);
      setDigits(["", "", "", "", "", ""]);
      setMsg("A new 6-digit verification code has been sent to your email.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyAndSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!pending) return;
    const otp = digits.join("");
    if (otp.length !== 6) {
      setErr("Please enter the complete 6-digit verification code.");
      return;
    }
    if (secondsLeft === 0) {
      setErr("Your verification code has expired. Please request a new code.");
      return;
    }

    setErr("");
    setMsg("");
    setBusy(true);
    try {
      const verifyRes = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: pending.email, otp }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) {
        setErr(verifyData.error || "Invalid verification code. Please try again.");
        return;
      }

      const appRes = await fetch("/api/auth/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: pending.fullName,
          email: pending.email,
          phone: pending.phone,
          address: pending.address,
          businessName: pending.businessName,
          estimatedUnits: pending.estimatedUnits,
        }),
      });
      const appData = await appRes.json();
      if (!appRes.ok) {
        setErr(appData.error || "Could not submit your application.");
        return;
      }

      sessionStorage.removeItem("rentsathi_pending_registration");
      sessionStorage.setItem(
        "rentsathi_submitted_application",
        JSON.stringify({
          applicationNumber: appData.applicationNumber,
          fullName: pending.fullName,
          email: pending.email,
          submittedAt: appData.submittedAt || new Date().toISOString(),
        })
      );
      router.push("/registration-status");
    } finally {
      setBusy(false);
    }
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8FAFC]">
      <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-sm space-y-6">
        <div className="flex items-center gap-2.5 font-bold text-xl text-[#101828]">
          <span className="w-9 h-9 rounded-xl bg-[#0F766E] flex items-center justify-center">
            <Building2 className="w-5 h-5 text-white" />
          </span>
          RentSathi
        </div>

        {!pending ? (
          <div className="text-center space-y-4 py-4">
            <MailCheck className="w-10 h-10 text-[#0F766E] mx-auto" />
            <h1 className="text-xl font-bold text-[#101828]">No Pending Verification</h1>
            <p className="text-sm text-[#64748B]">Please start from the property owner registration form.</p>
            <Link href="/owner/signup" className="inline-block px-5 py-2.5 rounded-xl bg-[#0F766E] text-white text-sm font-semibold">
              Go to Registration
            </Link>
          </div>
        ) : (
          <form onSubmit={handleVerifyAndSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-extrabold text-[#101828]">Verify Your Email</h1>
              <p className="text-sm text-[#475569]">
                Enter the 6-digit verification code sent to your registered email address{" "}
                <strong className="text-[#101828]">{maskEmail(pending.email)}</strong>.
              </p>
            </div>

            {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">{msg}</div>}
            {err && <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">{err}</div>}

            <div className="flex justify-between gap-2">
              {digits.map((d, i) => (
                <input
                  key={i}
                  ref={(el) => {
                    inputsRef.current[i] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={d}
                  onChange={(e) => updateDigit(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  className="w-12 h-14 text-center text-2xl font-bold rounded-xl border border-[#E2E8F0] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/30 outline-none bg-[#F8FAFC]"
                />
              ))}
            </div>

            <div className="flex items-center justify-between text-xs text-[#64748B]">
              <span>
                Code expires in: <strong className={secondsLeft < 60 ? "text-red-600" : "text-[#0F766E]"}>{mins}:{secs}</strong>
              </span>
              <button
                type="button"
                disabled={busy || resendCooldown > 0}
                onClick={handleResend}
                className="font-semibold text-[#0F766E] hover:underline disabled:text-[#94A3B8]"
              >
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend OTP"}
              </button>
            </div>

            <button
              type="submit"
              disabled={busy || digits.join("").length !== 6}
              className="w-full py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold disabled:opacity-60"
            >
              {busy ? "Verifying..." : "Verify & Submit Application"}
            </button>

            <Link href="/owner/signup" className="inline-flex items-center gap-1.5 text-xs text-[#64748B] hover:text-[#0F766E]">
              <ArrowLeft className="w-3.5 h-3.5" /> Change Email Address / Back to Registration
            </Link>
          </form>
        )}
      </div>
    </div>
  );
}
