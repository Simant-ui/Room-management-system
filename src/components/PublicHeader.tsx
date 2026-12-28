"use client";

import { useState } from "react";
import Link from "next/link";
import { Building2, Menu, X } from "lucide-react";

const NAV_LINKS = [
  { href: "/#features", label: "Features" },
  { href: "/#solutions", label: "Solutions" },
  { href: "/#product-tour", label: "Product" },
  { href: "/#calculator", label: "Calculator" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/marketplace", label: "Find Rentals" },
  { href: "/#faq", label: "FAQ" },
];

export function PublicHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur">
      <div className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 font-bold text-xl text-[#0F172A] tracking-tight shrink-0">
          <span className="w-9 h-9 rounded-xl bg-[#0F766E] flex items-center justify-center shadow-sm">
            <Building2 className="w-5 h-5 text-white" />
          </span>
          RentSathi
        </Link>

        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#475569]">
          {NAV_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-[#0F766E] transition-colors">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden sm:flex items-center gap-2.5 shrink-0">
          <Link
            href="/login"
            className="text-sm font-semibold text-[#0F172A] px-3.5 py-2 rounded-lg hover:bg-[#F8FAFC] transition-colors"
          >
            Login
          </Link>
          <Link
            href="/signup"
            className="text-sm font-semibold px-4 py-2 rounded-lg bg-[#0F766E] text-white hover:bg-[#115E59] transition-colors shadow-sm"
          >
            Get Started
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="lg:hidden p-2 rounded-lg border border-[#E2E8F0] text-[#0F172A]"
          aria-label="Toggle navigation"
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden border-t border-[#E2E8F0] bg-white px-5 py-4 space-y-2 shadow-lg">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block py-2 text-sm font-medium text-[#475569] hover:text-[#0F766E]"
            >
              {l.label}
            </Link>
          ))}
          <div className="pt-3 border-t border-[#E2E8F0] flex gap-2">
            <Link href="/login" onClick={() => setOpen(false)} className="flex-1 text-center py-2.5 rounded-lg border border-[#E2E8F0] text-sm font-semibold text-[#0F172A]">
              Login
            </Link>
            <Link href="/signup" onClick={() => setOpen(false)} className="flex-1 text-center py-2.5 rounded-lg bg-[#0F766E] text-white text-sm font-semibold">
              Get Started
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
