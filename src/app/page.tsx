import Link from "next/link";
import {
  Building2,
  ShieldCheck,
  QrCode,
  FileText,
  Users,
  Calculator,
  CheckCircle2,
} from "lucide-react";

const features = [
  {
    icon: Building2,
    title: "Properties, Floors & Rooms",
    desc: "Visual floor-by-floor room status grid separating occupancy from payment status.",
  },
  {
    icon: Calculator,
    title: "Double-Entry Accounting",
    desc: "Invoices, payments, and expenses automatically post balanced journal entries inside MongoDB transactions.",
  },
  {
    icon: QrCode,
    title: "Direct Owner Fonepay QR",
    desc: "Every landlord configures their own Static or Dynamic Fonepay QR so rent settles directly to their bank.",
  },
  {
    icon: FileText,
    title: "Automated Billing & Electricity",
    desc: "Auto-calculate meter units, generate PDF invoices, and prevent duplicate monthly bills.",
  },
  {
    icon: Users,
    title: "Tenant Portal & Marketplace",
    desc: "Subdomain-ready portal for tenants to view bills, upload payment proof, and download receipts.",
  },
  {
    icon: ShieldCheck,
    title: "100% Self-Hosted VPS Security",
    desc: "Docker Compose + MongoDB replica set + Redis + BullMQ + Nginx on Ubuntu 24.04 LTS.",
  },
];

const plans = [
  { name: "Free", price: "NPR 0", desc: "Up to 3 rental units", items: ["Basic rent management", "PDF invoices", "Static Fonepay QR"] },
  { name: "Starter", price: "NPR 299/mo", desc: "Up to 10 rental units", items: ["Automatic billing", "Electricity tracking", "Payment verification"] },
  { name: "Professional", price: "NPR 799/mo", desc: "Up to 50 rental units", highlight: true, items: ["Tenant portal", "Double-entry accounting", "Automated reminders"] },
  { name: "Business", price: "NPR 1,499/mo", desc: "Unlimited rental units", items: ["Multiple properties", "Staff permissions", "Priority support"] },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b bg-card/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="font-bold text-xl text-foreground tracking-tight flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#0F766E] flex items-center justify-center">
              <Building2 className="w-4 h-4 text-white" />
            </span>
            RentSathi
          </Link>
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#pricing" className="hover:text-foreground">Pricing</a>
            <Link href="/marketplace" className="hover:text-foreground">Find Rentals</Link>
            <Link href="/tenant" className="hover:text-foreground">Tenant Portal</Link>
            <Link href="/help" className="hover:text-foreground">Help Center</Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-medium px-3 py-2 rounded-lg hover:bg-muted">
              Login
            </Link>
            <Link
              href="/register"
              className="text-sm font-semibold px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:opacity-90"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-7xl mx-auto px-6 py-20 lg:py-28 text-center">
          <span className="inline-block px-3 py-1 rounded-full bg-accent text-accent-foreground text-xs font-semibold mb-5">
            Built for Nepal • NPR • BS/AD • Direct Owner Fonepay
          </span>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-foreground max-w-4xl mx-auto leading-[1.1]">
            Manage Your Properties. Simplify Your Rentals.
          </h1>
          <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto">
            Manage tenants, collect rent, automate billing, track expenses, and grow your rental business — all in one powerful self-hosted platform.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/register"
              className="px-6 py-3 rounded-lg bg-primary text-primary-foreground font-semibold hover:opacity-90"
            >
              Start Free Trial
            </Link>
            <Link
              href="/dashboard"
              className="px-6 py-3 rounded-lg border bg-card font-semibold hover:bg-muted"
            >
              Open Owner Dashboard
            </Link>
          </div>
        </section>

        <section id="features" className="max-w-7xl mx-auto px-6 pb-20">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => (
              <div key={f.title} className="rounded-xl border bg-card p-6 shadow-sm">
                <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center text-primary mb-4">
                  <f.icon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-base mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="pricing" className="border-t bg-card py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold tracking-tight">Simple, Transparent Pricing</h2>
              <p className="text-muted-foreground mt-2">Choose the plan that fits your rental portfolio.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {plans.map((p) => (
                <div
                  key={p.name}
                  className={`rounded-xl border p-6 flex flex-col ${
                    p.highlight ? "border-primary ring-2 ring-primary/20 bg-background" : "bg-background"
                  }`}
                >
                  <h3 className="font-bold text-lg">{p.name}</h3>
                  <p className="text-2xl font-bold text-primary mt-2">{p.price}</p>
                  <p className="text-xs text-muted-foreground mb-4">{p.desc}</p>
                  <ul className="space-y-2 text-sm flex-1 mb-6">
                    {p.items.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/register"
                    className={`text-center py-2 rounded-lg text-sm font-semibold ${
                      p.highlight ? "bg-primary text-primary-foreground" : "border bg-card hover:bg-muted"
                    }`}
                  >
                    Get Started
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t bg-[#0F172A] text-slate-300 py-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
          <p>© {new Date().getFullYear()} RentSathi. Self-Hosted Property Management SaaS.</p>
          <div className="flex gap-6">
            <Link href="/marketplace" className="hover:text-white">Marketplace</Link>
            <Link href="/help" className="hover:text-white">Help Center</Link>
            <Link href="/admin" className="hover:text-white">Super Admin</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
