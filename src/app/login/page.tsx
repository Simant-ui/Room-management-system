"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Eye, EyeOff, Users } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [accountType, setAccountType] = useState<"OWNER" | "TENANT">("OWNER");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
        body: JSON.stringify({ email, password }),
      });
      const contentType = res.headers.get("content-type") || "";
      const data = contentType.includes("application/json") ? await res.json() : null;
      if (!res.ok) {
        setError(data?.error || `Sign in failed (HTTP ${res.status}).`);
        return;
      }
      if (data?.redirectTo) {
        router.push(data.redirectTo);
      } else if (data?.user?.role === "SUPER_ADMIN") {
        router.push("/admin");
      } else if (data?.user?.role === "TENANT") {
        router.push("/tenant");
      } else {
        router.push("/dashboard");
      }
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <div className="w-full max-w-md rounded-xl border bg-card p-8 shadow-sm">
        <Link href="/" className="flex items-center gap-2.5 font-bold text-xl text-foreground mb-6">
          <span className="w-8 h-8 rounded-lg bg-[#0F766E] flex items-center justify-center">
            <Building2 className="w-4 h-4 text-white" />
          </span>
          RentSathi
        </Link>

        <h1 className="text-2xl font-bold mb-1">Sign in to your account</h1>
        <p className="text-sm text-muted-foreground mb-5">Select your account type to continue.</p>

        {/* Property Owner / Tenant Switcher (No Admin option on public login) */}
        <div className="grid grid-cols-2 gap-2 mb-5">
          <button
            type="button"
            onClick={() => setAccountType("OWNER")}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-lg border text-sm font-semibold transition-colors ${
              accountType === "OWNER"
                ? "bg-[#0F766E] text-white border-[#0F766E]"
                : "bg-background text-muted-foreground hover:bg-muted"
            }`}
          >
            <Building2 className="w-4 h-4" /> Property Owner
          </button>
          <button
            type="button"
            onClick={() => setAccountType("TENANT")}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-lg border text-sm font-semibold transition-colors ${
              accountType === "TENANT"
                ? "bg-[#0F766E] text-white border-[#0F766E]"
                : "bg-background text-muted-foreground hover:bg-muted"
            }`}
          >
            <Users className="w-4 h-4" /> Tenant
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              {accountType === "OWNER" ? "Email or Username (e.g. RSOWN-123456)" : "Registered Email"}
            </label>
            <input
              type="text"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder={accountType === "OWNER" ? "owner@example.com or RSOWN-..." : "tenant@example.com"}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 pr-10 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-primary text-primary-foreground py-2.5 text-sm font-semibold hover:opacity-90 disabled:opacity-60"
          >
            {loading ? "Signing in..." : `Sign In as ${accountType === "OWNER" ? "Property Owner" : "Tenant"}`}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          {accountType === "OWNER" ? (
            <>
              New Property Owner?{" "}
              <Link href="/register" className="text-primary font-medium hover:underline">
                Apply for an account
              </Link>
            </>
          ) : (
            <span>Tenant accounts are created by your property owner.</span>
          )}
        </p>
      </div>
    </div>
  );
}
