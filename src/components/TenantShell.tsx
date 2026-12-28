"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Home,
  FileText,
  CreditCard,
  History,
  Wrench,
  ShieldCheck,
  Store,
  Settings,
  HelpCircle,
  LogOut,
  Menu,
  X,
  Moon,
  Sun,
  ChevronLeft,
  ChevronRight,
  Building2,
  MoreHorizontal,
  Briefcase,
} from "lucide-react";

const NAV_GROUPS = [
  {
    label: "OVERVIEW",
    items: [
      { href: "/tenant", label: "Dashboard", icon: LayoutDashboard },
      { href: "/tenant/businesses", label: "My Businesses", icon: Briefcase },
      { href: "/tenant/rentals", label: "My Rentals", icon: Home },
    ],
  },
  {
    label: "BILLING & PAYMENTS",
    items: [
      { href: "/tenant/bills", label: "My Bills & Invoices", icon: FileText },
      { href: "/tenant/pay", label: "Pay Rent (QR)", icon: CreditCard },
      { href: "/tenant/payments", label: "Payment History", icon: History },
    ],
  },
  {
    label: "RENTAL MANAGEMENT",
    items: [
      { href: "/tenant/agreements", label: "Agreements & Deposit", icon: ShieldCheck },
      { href: "/tenant/maintenance", label: "Maintenance Requests", icon: Wrench },
    ],
  },
  {
    label: "SERVICES",
    items: [
      { href: "/marketplace", label: "Find Rentals", icon: Store },
      { href: "/tenant/settings", label: "Profile & Settings", icon: Settings },
      { href: "/help", label: "Help & Support", icon: HelpCircle },
    ],
  },
];

export function TenantShell({
  children,
  title,
  subtitle,
  userEmail,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  userEmail?: string;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [todayLabel, setTodayLabel] = useState("");

  useEffect(() => {
    setTodayLabel(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kathmandu",
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(new Date())
    );
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/tenant/login";
  }

  const sidebar = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-[#E2E8F0] dark:border-slate-800 text-[#334155] dark:text-slate-200 select-none">
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#E2E8F0] dark:border-slate-800">
        <Link href="/tenant" className="flex items-center gap-2.5 font-bold text-[#101828] dark:text-white tracking-tight">
          <span className="w-8 h-8 rounded-lg bg-[#0F766E] flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4 text-white" />
          </span>
          {!collapsed && (
            <div className="leading-tight">
              <span className="text-base block">RentSathi</span>
              <span className="text-[10px] font-medium text-[#0F766E] block">Tenant Workspace</span>
            </div>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:inline-flex p-1.5 rounded-md hover:bg-[#F0F9F7] text-[#64748B]"
          aria-label="Toggle sidebar"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-md hover:bg-[#F0F9F7] text-[#64748B]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="px-3 mb-1.5 text-[10px] font-semibold tracking-wider text-[#94A3B8] uppercase">
                {group.label}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active =
                  item.href === "/tenant"
                    ? pathname === "/tenant" || pathname === "/tenant/dashboard"
                    : pathname?.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? "bg-[#0F766E] text-white shadow-sm"
                        : "text-[#475569] dark:text-slate-300 hover:bg-[#F0F9F7] dark:hover:bg-slate-800 hover:text-[#0F766E]"
                    }`}
                  >
                    <item.icon className="w-4 h-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-[#E2E8F0] dark:border-slate-800 space-y-2">
        {!collapsed && userEmail && (
          <p className="px-3 text-[11px] text-[#64748B] truncate">{userEmail}</p>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-[#64748B] hover:bg-red-50 hover:text-red-600 transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-slate-950 text-[#101828] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className={`hidden lg:block shrink-0 transition-all duration-200 ${collapsed ? "w-16" : "w-64"}`}>
        <div className="sticky top-0 h-screen">{sidebar}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 max-w-[80vw] h-full shadow-xl">{sidebar}</div>
          <div className="flex-1 bg-black/30" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 pb-16 lg:pb-0">
        <header className="sticky top-0 z-30 h-16 border-b border-[#E2E8F0] dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#E2E8F0] hover:bg-[#F0F9F7]"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="text-sm font-semibold text-[#101828] dark:text-white">Tenant Portal</span>
          </div>

          <div className="flex items-center gap-2.5">
            {todayLabel && (
              <span className="hidden sm:inline-block text-xs font-medium px-2.5 py-1 rounded-md bg-[#F0F9F7] border border-[#CCFBF1] text-[#0F766E]">
                {todayLabel} • NPT
              </span>
            )}
            <Link
              href="/tenant/pay"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold"
            >
              <CreditCard className="w-3.5 h-3.5" /> Pay Rent
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 hover:bg-[#F0F9F7]"
              aria-label="Toggle theme"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-6xl w-full mx-auto space-y-6">
          {(title || subtitle) && (
            <div>
              {title && <h1 className="text-2xl font-bold tracking-tight text-[#101828] dark:text-white">{title}</h1>}
              {subtitle && <p className="text-sm text-[#64748B] mt-0.5">{subtitle}</p>}
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white dark:bg-slate-900 border-t border-[#E2E8F0] dark:border-slate-800 grid grid-cols-5 h-16">
        {[
          { href: "/tenant", label: "Home", icon: LayoutDashboard },
          { href: "/tenant/bills", label: "Bills", icon: FileText },
          { href: "/tenant/rentals", label: "Rentals", icon: Home },
          { href: "/tenant/maintenance", label: "Requests", icon: Wrench },
        ].map((item) => {
          const active =
            item.href === "/tenant"
              ? pathname === "/tenant" || pathname === "/tenant/dashboard"
              : pathname?.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
                active ? "text-[#0F766E]" : "text-[#64748B]"
              }`}
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#64748B]"
        >
          <MoreHorizontal className="w-4 h-4" />
          More
        </button>
      </nav>
    </div>
  );
}
