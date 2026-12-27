"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  DoorOpen,
  Users,
  FileText,
  CreditCard,
  ShieldCheck,
  QrCode,
  Calculator,
  Receipt,
  Wrench,
  Store,
  HelpCircle,
  Menu,
  X,
  Moon,
  Sun,
  LogOut,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const NAV_GROUPS = [
  {
    label: "OVERVIEW",
    items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "PROPERTY MANAGEMENT",
    items: [
      { href: "/dashboard/properties", label: "Properties", icon: Building2 },
      { href: "/dashboard/units", label: "Rooms & Floors", icon: DoorOpen },
      { href: "/dashboard/assets", label: "Assets", icon: Receipt },
    ],
  },
  {
    label: "TENANT & RENT",
    items: [
      { href: "/dashboard/tenants", label: "Tenants CRM", icon: Users },
      { href: "/dashboard/agreements", label: "Agreements", icon: FileText },
      { href: "/dashboard/invoices", label: "Rent Invoices", icon: CreditCard },
      { href: "/dashboard/collections", label: "Collections", icon: ShieldCheck },
    ],
  },
  {
    label: "PAYMENTS",
    items: [
      { href: "/dashboard/payments/verifications", label: "Payment Verification", icon: ShieldCheck },
      { href: "/dashboard/settings/payment-gateways/fonepay", label: "Fonepay Gateway", icon: QrCode },
    ],
  },
  {
    label: "ACCOUNTING",
    items: [
      { href: "/dashboard/accounting", label: "General Ledger", icon: Calculator },
      { href: "/dashboard/expenses", label: "Expenses", icon: Receipt },
    ],
  },
  {
    label: "OPERATIONS",
    items: [
      { href: "/dashboard/staff", label: "Managers & Staff", icon: Users },
      { href: "/dashboard/maintenance", label: "Maintenance", icon: Wrench },
      { href: "/dashboard/vendors", label: "Vendors", icon: Building2 },
      { href: "/dashboard/support", label: "Support Tickets", icon: HelpCircle },
      { href: "/marketplace", label: "Marketplace", icon: Store },
    ],
  },
];

export function DashboardShell({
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

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0F172A] text-slate-200 select-none">
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800">
        <Link href="/dashboard" className="flex items-center gap-2.5 font-bold text-white tracking-tight">
          <span className="w-8 h-8 rounded-lg bg-[#0F766E] flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4 text-white" />
          </span>
          {!collapsed && <span className="text-lg">RentSathi</span>}
        </Link>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:inline-flex p-1.5 rounded-md hover:bg-slate-800 text-slate-400"
          aria-label="Toggle sidebar"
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
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="px-3 mb-1.5 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                {group.label}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active =
                  item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname?.startsWith(item.href);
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
      {/* Desktop Sidebar */}
      <aside className={`hidden lg:block shrink-0 transition-all duration-200 ${collapsed ? "w-16" : "w-64"}`}>
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 max-w-[80vw] h-full shadow-xl">{sidebarContent}</div>
          <div className="flex-1 bg-black/40" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 border-b bg-card/95 backdrop-blur px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border hover:bg-muted"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="hidden sm:flex items-center gap-2 rounded-lg border bg-background px-3 py-1.5 text-sm text-muted-foreground w-64">
              <Search className="w-4 h-4" />
              <input
                type="text"
                placeholder="Search tenants, rooms, invoices..."
                className="bg-transparent outline-none w-full text-foreground placeholder:text-muted-foreground text-xs"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {todayLabel && (
              <span className="hidden md:inline-block text-xs font-medium px-2.5 py-1 rounded-md bg-accent text-accent-foreground">
                {todayLabel} • NPT
              </span>
            )}
            <Link
              href="/dashboard/invoices"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90"
            >
              <CreditCard className="w-3.5 h-3.5" /> New Invoice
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
