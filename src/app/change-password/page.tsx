"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Eye, EyeOff } from "lucide-react";

export default function ChangePasswordPage() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);

  const strength =
    newPassword.length >= 12 && /[A-Z]/.test(newPassword) && /[0-9]/.test(newPassword) && /[^A-Za-z0-9]/.test(newPassword)
      ? { label: "Strong", color: "bg-emerald-500", width: "w-full" }
      : newPassword.length >= 8
        ? { label: "Medium", color: "bg-amber-500", width: "w-2/3" }
        : newPassword.length > 0
          ? { label: "Weak", color: "bg-red-500", width: "w-1/3" }
          : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (newPassword.length < 8) {
      setErr("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErr("New password and confirmation do not match.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Could not change password.");
        return;
      }
      router.push(data.redirectTo || "/owner/login?passwordChanged=1");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8FAFC]">
      <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-sm space-y-5">
        <div className="flex items-center gap-2.5 text-[#0F766E] font-bold text-xl">
          <ShieldCheck className="w-6 h-6" /> Change Your Password
        </div>
        <p className="text-sm text-[#64748B]">
          For your security, please change your temporary password before accessing your RentSathi Owner Account.
        </p>

        {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">Current Password *</label>
            <div className="relative">
              <input
                type={show ? "text" : "password"}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 pr-10 text-sm bg-white"
              />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2.5 top-2.5 text-[#64748B]">
                {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">New Password (min 8 characters) *</label>
            <input
              type={show ? "text" : "password"}
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
            />
            {strength && (
              <div className="mt-1.5 space-y-1">
                <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                  <div className={`h-full ${strength.color} ${strength.width} transition-all`} />
                </div>
                <p className="text-[11px] text-[#64748B]">Strength: <strong>{strength.label}</strong></p>
              </div>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">Confirm New Password *</label>
            <input
              type={show ? "text" : "password"}
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white py-2.5 text-sm font-semibold disabled:opacity-60"
          >
            {saving ? "Updating Password..." : "Change Password & Return to Login"}
          </button>
        </form>
      </div>
    </div>
  );
}
