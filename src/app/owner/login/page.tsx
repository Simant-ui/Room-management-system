"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Eye, EyeOff } from "lucide-react";

export default function OwnerLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("passwordChanged") === "1") {
      setNotice(
        "Your password has been changed successfully. Please sign in again using your registered email address and new password."
      );
    }
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: identifier,
          password,
          expectedRole: "OWNER",
        }),
      });
      const contentType = res.headers.get("content-type") || "";
      const data = contentType.includes("application/json") ? await res.json() : null;
      if (!res.ok) {
        setError(data?.error || "Invalid username or password.");
        return;
      }
      router.push(data?.redirectTo || "/owner/dashboard");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8FAFC]">
      <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-sm space-y-5">
        <Link href="/" className="flex items-center gap-2.5 font-bold text-xl text-[#0F172A]">
          <span className="w-9 h-9 rounded-xl bg-[#0F766E] flex items-center justify-center">
            <Building2 className="w-5 h-5 text-white" />
          </span>
          RentSathi
        </Link>

        <div>
          <h1 className="text-2xl font-bold text-[#101828]">Property Owner Login</h1>
          <p className="text-sm text-[#64748B] mt-1">Sign in to manage your properties, tenants, and billing.</p>
        </div>

        {notice && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
            {notice}
          </div>
        )}

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Registered Email Address</label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="owner@example.com"
              className="w-full rounded-lg border border-[#E2E8F0] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <div className="relative">
              <input
                type={show ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] px-3.5 py-2.5 pr-10 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                className="absolute right-3 top-2.5 text-[#64748B]"
                aria-label="Toggle password visibility"
              >
                {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white py-2.5 text-sm font-semibold disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Login as Property Owner"}
          </button>
        </form>

        <div className="text-center text-xs text-[#64748B] space-y-2 pt-2 border-t border-[#E2E8F0]">
          <p>
            New Property Owner?{" "}
            <Link href="/owner/signup" className="text-[#0F766E] font-semibold hover:underline">
              Register as Property Owner
            </Link>
          </p>
          <p>
            <Link href="/tenant/login" className="hover:underline">Switch to Tenant Login</Link> •{" "}
            <Link href="/" className="hover:underline">Back to Homepage</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
