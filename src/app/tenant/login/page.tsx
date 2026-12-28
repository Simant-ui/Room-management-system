"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Users, Eye, EyeOff, Building2 } from "lucide-react";

export default function TenantLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          expectedRole: "TENANT",
        }),
      });
      const contentType = res.headers.get("content-type") || "";
      const data = contentType.includes("application/json") ? await res.json() : null;
      if (!res.ok) {
        setError(data?.error || "Invalid email or password.");
        return;
      }
      router.push(data?.redirectTo || "/tenant/dashboard");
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

        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#0F766E]">
            <Users className="w-5 h-5" />
            <h1 className="text-2xl font-bold text-[#101828]">Tenant Login</h1>
          </div>
          <p className="text-sm text-[#64748B]">
            Use the login credentials provided by your property owner.
          </p>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Registered Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tenant@example.com"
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
            {loading ? "Signing in..." : "Login as Tenant"}
          </button>
        </form>

        <div className="text-center text-xs text-[#64748B] space-y-2 pt-2 border-t border-[#E2E8F0]">
          <p>
            <Link href="/owner/login" className="hover:underline">Switch to Property Owner Login</Link> •{" "}
            <Link href="/" className="hover:underline">Back to Homepage</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
