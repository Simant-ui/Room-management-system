"use client";

import { useState, useEffect, useRef } from "react";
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
  Plus,
  Settings,
  Sparkles,
  Inbox,
  PlusCircle,
  Layers,
  Package,
} from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  advancedOnly?: boolean;
}

const NAV_GROUPS: Array<{ label: string; items: NavItem[] }> = [
  {
    label: "OVERVIEW",
    items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "PROPERTIES",
    items: [
      { href: "/dashboard/properties", label: "My Properties", icon: Building2 },
      { href: "/dashboard/units", label: "Rooms & Floors", icon: DoorOpen },
      { href: "/dashboard/assets", label: "Assets", icon: Package, advancedOnly: true },
    ],
  },
  {
    label: "TENANTS & RENT",
    items: [
      { href: "/dashboard/tenants", label: "Tenants", icon: Users },
      { href: "/dashboard/agreements", label: "Agreements", icon: FileText },
      { href: "/dashboard/invoices", label: "Rent Invoices", icon: CreditCard },
      { href: "/dashboard/collections", label: "Collections", icon: ShieldCheck },
    ],
  },
  {
    label: "PAYMENTS",
    items: [
      { href: "/dashboard/payments/verifications", label: "Payment Verification", icon: ShieldCheck },
      { href: "/dashboard/settings/payment-gateways/fonepay", label: "Fonepay QR", icon: QrCode },
    ],
  },
  {
    label: "ACCOUNTING",
    items: [
      { href: "/dashboard/expenses", label: "Expenses", icon: Receipt },
      { href: "/dashboard/accounting", label: "General Ledger", icon: Calculator, advancedOnly: true },
    ],
  },
  {
    label: "MARKETPLACE",
    items: [
      { href: "/dashboard/marketplace", label: "My Listings", icon: Store },
      { href: "/dashboard/marketplace/new", label: "Add Listing", icon: PlusCircle },
      { href: "/dashboard/inquiries", label: "Inquiries", icon: Inbox },
    ],
  },
  {
    label: "OPERATIONS",
    items: [
      { href: "/dashboard/maintenance", label: "Maintenance", icon: Wrench },
      { href: "/dashboard/staff", label: "Staff & Managers", icon: Users, advancedOnly: true },
      { href: "/dashboard/vendors", label: "Vendors", icon: Building2, advancedOnly: true },
      { href: "/dashboard/support", label: "Help & Support", icon: HelpCircle },
    ],
  },
  {
    label: "WORKSPACE",
    items: [
      { href: "/dashboard/subscription", label: "Subscription", icon: Sparkles },
      { href: "/dashboard/settings", label: "Settings", icon: Settings },
    ],
  },
];

const QUICK_CREATE = [
  { label: "Add Property", href: "/dashboard/properties", icon: Building2 },
  { label: "Add Room / Unit", href: "/dashboard/units", icon: DoorOpen },
  { label: "Add Tenant", href: "/dashboard/tenants", icon: Users },
  { label: "Create Invoice", href: "/dashboard/invoices/new", icon: CreditCard },
  { label: "Add Expense", href: "/dashboard/expenses", icon: Receipt },
  { label: "List on Marketplace", href: "/dashboard/marketplace/new", icon: Store },
];

interface SearchResult {
  properties?: Array<{ _id: string; name: string; city?: string }>;
  tenants?: Array<{ _id: string; fullName: string; unitNumber?: string }>;
  invoices?: Array<{ _id: string; invoiceNumber: string; totalAmount?: number }>;
}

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
  const [advancedMode, setAdvancedMode] = useState(true);
  const [todayLabel, setTodayLabel] = useState("");
  const [quickOpen, setQuickOpen] = useState(false);

  // Global search state
  const [searchQ, setSearchQ] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTodayLabel(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kathmandu",
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(new Date())
    );
    try {
      const savedMode = localStorage.getItem("rentsathi_workspace_mode");
      if (savedMode === "simple") setAdvancedMode(false);
    } catch {}
  }, []);

  useEffect(() => {
    const q = searchQ.trim();
    if (q.length < 2) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(q)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d) {
            setSearchResults(d);
            setSearchOpen(true);
          }
        })
        .catch(() => {});
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQ]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function toggleMode() {
    const next = !advancedMode;
    setAdvancedMode(next);
    try {
      localStorage.setItem("rentsathi_workspace_mode", next ? "advanced" : "simple");
    } catch {}
  }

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
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 text-[#334155] dark:text-slate-200 border-r border-[#E2E8F0] dark:border-slate-800 select-none">
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#E2E8F0] dark:border-slate-800">
        <Link href="/dashboard" className="flex items-center gap-2.5 font-bold text-[#101828] dark:text-white tracking-tight">
          <span className="w-8 h-8 rounded-lg bg-[#0F766E] flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4 text-white" />
          </span>
          {!collapsed && (
            <div className="leading-tight">
              <span className="text-base block">RentSathi</span>
              <span className="text-[10px] font-medium text-[#0F766E] block">Owner Workspace</span>
            </div>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:inline-flex p-1.5 rounded-md hover:bg-[#F0F9F7] dark:hover:bg-slate-800 text-[#64748B]"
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

      {/* Mode Switcher */}
      {!collapsed && (
        <div className="px-3 pt-3">
          <button
            type="button"
            onClick={toggleMode}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#F0F9F7] dark:bg-slate-800 border border-[#CCFBF1] dark:border-slate-700 text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6]"
          >
            <span className="inline-flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              {advancedMode ? "Advanced Mode" : "Simple Mode"}
            </span>
            <span className="text-[10px] underline">Switch</span>
          </button>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-5">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((i) => advancedMode || !i.advancedOnly);
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.label}>
              {!collapsed && (
                <p className="px-3 mb-1.5 text-[10px] font-semibold tracking-wider text-[#94A3B8] uppercase">
                  {group.label}
                </p>
              )}
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const active =
                    item.href === "/dashboard"
                      ? pathname === "/dashboard"
                      : item.href === "/dashboard/marketplace"
                        ? pathname === "/dashboard/marketplace"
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
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#E2E8F0] dark:border-slate-800">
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

  const hasResults =
    searchResults &&
    ((searchResults.properties?.length || 0) > 0 ||
      (searchResults.tenants?.length || 0) > 0 ||
      (searchResults.invoices?.length || 0) > 0);

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-slate-950 text-[#101828] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className={`hidden lg:block shrink-0 transition-all duration-200 ${collapsed ? "w-16" : "w-64"}`}>
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 max-w-[80vw] h-full shadow-xl">{sidebarContent}</div>
          <div className="flex-1 bg-black/30" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 pb-16 lg:pb-0">
        <header className="sticky top-0 z-30 h-16 border-b border-[#E2E8F0] dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#E2E8F0] hover:bg-[#F0F9F7]"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Live Global Search */}
            <div ref={searchRef} className="relative hidden sm:block">
              <div className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 px-3 py-1.5 text-sm w-64 md:w-72">
                <Search className="w-4 h-4 text-[#64748B] shrink-0" />
                <input
                  type="text"
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  onFocus={() => searchResults && setSearchOpen(true)}
                  placeholder="Search tenants, properties, invoices..."
                  className="bg-transparent outline-none w-full text-xs text-[#101828] dark:text-white placeholder:text-[#94A3B8]"
                />
              </div>
              {searchOpen && searchResults && (
                <div className="absolute left-0 mt-1.5 w-80 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 shadow-xl p-2 z-50 space-y-2 max-h-80 overflow-y-auto">
                  {!hasResults ? (
                    <p className="text-xs text-[#64748B] p-2">No matching records found.</p>
                  ) : (
                    <>
                      {searchResults.properties && searchResults.properties.length > 0 && (
                        <div>
                          <p className="text-[10px] font-semibold uppercase text-[#94A3B8] px-2">Properties</p>
                          {searchResults.properties.map((p) => (
                            <Link key={p._id} href="/dashboard/properties" onClick={() => setSearchOpen(false)} className="block px-2 py-1.5 rounded-lg hover:bg-[#F0F9F7] text-xs">
                              <span className="font-semibold">{p.name}</span> {p.city ? `• ${p.city}` : ""}
                            </Link>
                          ))}
                        </div>
                      )}
                      {searchResults.tenants && searchResults.tenants.length > 0 && (
                        <div>
                          <p className="text-[10px] font-semibold uppercase text-[#94A3B8] px-2">Tenants</p>
                          {searchResults.tenants.map((t) => (
                            <Link key={t._id} href="/dashboard/tenants" onClick={() => setSearchOpen(false)} className="block px-2 py-1.5 rounded-lg hover:bg-[#F0F9F7] text-xs">
                              <span className="font-semibold">{t.fullName}</span> {t.unitNumber ? `• Unit ${t.unitNumber}` : ""}
                            </Link>
                          ))}
                        </div>
                      )}
                      {searchResults.invoices && searchResults.invoices.length > 0 && (
                        <div>
                          <p className="text-[10px] font-semibold uppercase text-[#94A3B8] px-2">Invoices</p>
                          {searchResults.invoices.map((inv) => (
                            <Link key={inv._id} href="/dashboard/invoices" onClick={() => setSearchOpen(false)} className="block px-2 py-1.5 rounded-lg hover:bg-[#F0F9F7] text-xs">
                              <span className="font-semibold">{inv.invoiceNumber}</span>
                            </Link>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {todayLabel && (
              <span className="hidden md:inline-block text-xs font-medium px-2.5 py-1 rounded-md bg-[#F0F9F7] border border-[#CCFBF1] text-[#0F766E]">
                {todayLabel} • NPT
              </span>
            )}

            {/* Quick Create Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setQuickOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Quick Create
              </button>
              {quickOpen && (
                <div className="absolute right-0 mt-1.5 w-52 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 shadow-xl p-1.5 z-50">
                  {QUICK_CREATE.map((qc) => (
                    <Link
                      key={qc.label}
                      href={qc.href}
                      onClick={() => setQuickOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#334155] dark:text-slate-200 hover:bg-[#F0F9F7] hover:text-[#0F766E]"
                    >
                      <qc.icon className="w-3.5 h-3.5 text-[#0F766E]" />
                      {qc.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>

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

        <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto space-y-6">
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
          { href: "/dashboard", label: "Home", icon: LayoutDashboard },
          { href: "/dashboard/units", label: "Rooms", icon: DoorOpen },
          { href: "/dashboard/tenants", label: "Tenants", icon: Users },
          { href: "/dashboard/invoices", label: "Invoices", icon: CreditCard },
          { href: "/dashboard/marketplace", label: "Market", icon: Store },
        ].map((item) => {
          const active = item.href === "/dashboard" ? pathname === "/dashboard" : pathname?.startsWith(item.href);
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
      </nav>
    </div>
  );
}
