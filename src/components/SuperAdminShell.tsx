"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Building2,
  Package,
  QrCode,
  LifeBuoy,
  ScrollText,
  Server,
  LogOut,
  Menu,
  X,
  Moon,
  Sun,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";

const ADMIN_NAV = [
  {
    label: "OVERVIEW",
    items: [{ href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "USER & PROPERTY",
    items: [
      { href: "/admin/applications", label: "Owner Applications", icon: ShieldCheck },
      { href: "/admin/registration-codes", label: "Registration Codes", icon: Package },
      { href: "/admin/users", label: "Users & Owners", icon: Users },
      { href: "/admin/properties", label: "All Properties", icon: Building2 },
      { href: "/admin/marketplace", label: "Marketplace Control", icon: ShieldCheck },
    ],
  },
  {
    label: "SAAS & PAYMENTS",
    items: [
      { href: "/admin/trials", label: "Trials & Access", icon: ShieldCheck },
      { href: "/admin/plans", label: "Subscription Plans", icon: Package },
      { href: "/admin/fonepay", label: "Fonepay Oversight", icon: QrCode },
    ],
  },
  {
    label: "OPERATIONS",
    items: [{ href: "/admin/support", label: "Support Tickets", icon: LifeBuoy }],
  },
  {
    label: "SYSTEM ADMINISTRATION",
    items: [
      { href: "/admin/vps", label: "VPS & DB Monitor", icon: Server },
      { href: "/admin/audit-logs", label: "Audit Logs", icon: ScrollText },
    ],
  },
];

export function SuperAdminShell({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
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
    window.location.href = "/login";
  }

  const sidebar = (
    <div className="flex flex-col h-full bg-[#0F172A] text-slate-200 select-none">
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800">
        <Link href="/admin" className="flex items-center gap-2.5 font-bold text-white tracking-tight">
          <span className="w-8 h-8 rounded-lg bg-[#0F766E] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4 text-white" />
          </span>
          {!collapsed && <span className="text-base">RentSathi Admin</span>}
        </Link>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:inline-flex p-1.5 rounded-md hover:bg-slate-800 text-slate-400"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-md hover:bg-slate-800 text-slate-400"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-5">
        {ADMIN_NAV.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="px-3 mb-1.5 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                {group.label}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active =
                  item.href === "/admin" ? pathname === "/admin" : pathname?.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? "bg-[#0F766E] text-white"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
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

      <div className="p-3 border-t border-slate-800">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      <aside className={`hidden lg:block shrink-0 transition-all duration-200 ${collapsed ? "w-16" : "w-64"}`}>
        <div className="sticky top-0 h-screen">{sidebar}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 max-w-[80vw] h-full shadow-xl">{sidebar}</div>
          <div className="flex-1 bg-black/40" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 border-b bg-card/95 backdrop-blur px-4 lg:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border hover:bg-muted"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="text-xs font-semibold px-2.5 py-1 rounded bg-[#0F766E]/10 text-[#0F766E]">
              SUPER ADMIN CONTROL
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            {todayLabel && (
              <span className="hidden md:inline-block text-xs font-medium px-2.5 py-1 rounded-md bg-muted text-muted-foreground">
                {todayLabel} • Asia/Kathmandu
              </span>
            )}
            <Link href="/" className="text-xs px-3 py-1.5 rounded-lg border hover:bg-muted">
              Public Site
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg border hover:bg-muted"
              aria-label="Toggle theme"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto space-y-6">
          {(title || subtitle) && (
            <div>
              {title && <h1 className="text-2xl font-bold tracking-tight">{title}</h1>}
              {subtitle && <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
