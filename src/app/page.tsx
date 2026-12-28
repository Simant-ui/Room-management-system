import Link from "next/link";
import {
  Building2,
  Users,
  FileText,
  QrCode,
  Zap,
  ShieldCheck,
  TrendingUp,
  Wrench,
  KeyRound,
  Store,
  CheckCircle2,
  ArrowRight,
  Smartphone,
  Clock,
} from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { ProductTour } from "@/components/ProductTour";
import { RentCalculator } from "@/components/RentCalculator";
import { FaqAccordion } from "@/components/FaqAccordion";

const BENEFITS = [
  "Eliminate messy registers and manual spreadsheets",
  "Automate monthly rent and electricity billing",
  "Track occupied, vacant, and overdue rooms instantly",
  "Collect rent directly into your own bank account",
  "Keep security deposits separate from rental income",
  "Manage property managers and staff permissions",
];

const BENTO_FEATURES = [
  { icon: Building2, title: "Property & Room Management", desc: "Organize multiple properties, buildings, floors, flats, rooms, shops, and commercial spaces in one place." },
  { icon: Users, title: "Tenant Management", desc: "Store tenant profiles, agreements, emergency contacts, rental history, and balances effortlessly." },
  { icon: FileText, title: "Automatic Rent Billing", desc: "Generate itemized monthly invoices with due dates, discounts, and printable PDF receipts." },
  { icon: QrCode, title: "Direct Fonepay Collection", desc: "Upload your own Fonepay QR for each property so rent settles directly into your registered bank account." },
  { icon: Zap, title: "Electricity & Water Billing", desc: "Enter meter readings to calculate consumed units and charges with zero arithmetic mistakes." },
  { icon: TrendingUp, title: "Financial Records & Reports", desc: "Automatically organize rental income, expenses, payments, and clear profit & loss summaries." },
  { icon: ShieldCheck, title: "Security Deposit Tracking", desc: "Keep refundable deposits organized with deductions, refunds, and final checkout records." },
  { icon: Wrench, title: "Maintenance & Vendors", desc: "Receive repair complaints, track progress, and assign plumbers, electricians, or staff." },
  { icon: Smartphone, title: "Mobile Tenant Portal", desc: "Give tenants a clean portal to view bills, upload payment proof, and download verified receipts." },
];

const SOLUTIONS = [
  { title: "Individual Landlords", desc: "Simple enough for a single house or a few flats — no accounting background required.", icon: KeyRound },
  { title: "Apartments & Flats", desc: "Manage floors, units, utilities, agreements, and recurring billing across entire buildings.", icon: Building2 },
  { title: "Commercial Buildings", desc: "Track offices, shops, shutters, monthly leases, and property-wise profitability.", icon: Store },
  { title: "Hostels & PGs", desc: "Organize bed occupancy, monthly dues, deposits, and simple mobile rent collection.", icon: Users },
  { title: "Shops & Offices", desc: "Issue clear branded invoices, collect payments directly, and monitor overdue balances.", icon: FileText },
  { title: "Property Management Firms", desc: "Oversee multiple properties with dedicated managers, accountants, and staff permissions.", icon: TrendingUp },
];

const HOW_IT_WORKS = [
  { step: "01", title: "Register Your Owner Account", desc: "Complete the Property Owner registration form and verify your email with a 6-digit code." },
  { step: "02", title: "Get Approved", desc: "Our team reviews your application and sends your login credentials once approved." },
  { step: "03", title: "Add Your Properties", desc: "Set up your properties, buildings, floors, rooms, and your own Fonepay QR code." },
  { step: "04", title: "Add Your Tenants", desc: "Create tenant accounts, record security deposits, and link rental agreements." },
  { step: "05", title: "Manage & Grow", desc: "Generate invoices, verify rent payments, track expenses, and view clear financial reports." },
];

const FONEPAY_STEPS = [
  "Owner creates invoice",
  "Tenant receives bill",
  "Scans owner's Fonepay QR",
  "Completes payment",
  "Owner verifies payment",
  "Receipt generated",
];

const PLANS = [
  { name: "Free", price: "NPR 0", period: "/month", desc: "Best for getting started", features: ["Up to 3 rental units", "Basic tenant management", "Printable PDF invoices", "Your own Fonepay QR"] },
  { name: "Starter", price: "NPR 299", period: "/month", desc: "For growing landlords", features: ["Up to 10 rental units", "Electricity & water billing", "Payment verification", "Expense tracking"] },
  { name: "Professional", price: "NPR 799", period: "/month", desc: "Most popular for apartments", highlight: true, features: ["Up to 50 rental units", "Mobile Tenant Portal", "Financial reports", "Managers & staff"] },
  { name: "Business", price: "NPR 1,499", period: "/month", desc: "For property firms", features: ["Unlimited rental units", "Multiple properties", "Full permission controls", "Priority support"] },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#101828]">
      <PublicHeader />

      <main className="flex-1">
        {/* Split Hero Section */}
        <section className="relative overflow-hidden border-b border-[#E2E8F0] bg-white">
          <div className="max-w-7xl mx-auto px-5 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F0F9F7] border border-[#CCFBF1] text-[#0F766E] text-xs font-semibold">
                Smarter Rental Management for Nepal
              </span>
              <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight text-[#101828] leading-[1.08]">
                Your Properties.
                <br />
                Your Tenants.
                <br />
                <span className="text-[#0F766E]">One Powerful Platform.</span>
              </h1>
              <p className="text-base md:text-lg text-[#475569] leading-relaxed max-w-xl">
                Manage properties, organize tenants, automate monthly billing, collect rent, and track your finances — all from one simple and powerful platform.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#0F766E] text-white font-semibold text-sm hover:bg-[#115E59] transition-colors shadow-sm"
                >
                  Get Started <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-[#E2E8F0] bg-white text-[#0F172A] font-semibold text-sm hover:bg-[#F8FAFC] transition-colors"
                >
                  Sign In
                </Link>
                <a href="#features" className="text-sm font-semibold text-[#0F766E] hover:underline px-2">
                  Explore Features
                </a>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-2 pt-3 text-xs font-medium text-[#64748B]">
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-[#0F766E]" /> Easy to use</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-[#0F766E]" /> Designed for Nepal</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-[#0F766E]" /> Direct bank settlement</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-[#0F766E]" /> Mobile-friendly</span>
              </div>
            </div>

            {/* Realistic Dashboard Preview Card */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-[#CCFBF1] bg-[#F0F9F7] p-4 shadow-xl shadow-[#0F766E]/10">
                <div className="rounded-xl bg-[#F8FAFC] p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-[#64748B] uppercase tracking-wider">Owner Overview</p>
                      <p className="text-base font-bold text-[#101828]">Sunrise Apartments</p>
                    </div>
                    <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-[#CCFBF1] text-[#115E59]">
                      Sample Data
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-white border border-[#E2E8F0] p-3.5">
                      <p className="text-[11px] text-[#64748B]">Monthly Income</p>
                      <p className="text-xl font-bold text-[#0F766E] tabular-nums mt-0.5">NPR 4,85,000</p>
                    </div>
                    <div className="rounded-xl bg-white border border-[#E2E8F0] p-3.5">
                      <p className="text-[11px] text-[#64748B]">Occupancy Rate</p>
                      <p className="text-xl font-bold text-[#101828] tabular-nums mt-0.5">92% (22/24)</p>
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border border-[#E2E8F0] p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
                      <span>Recent Payments</span>
                      <span className="text-[#0F766E]">Verified</span>
                    </div>
                    {[
                      { unit: "Unit 101 • Flat A", amount: "NPR 22,000" },
                      { unit: "Unit 203 • Office", amount: "NPR 35,500" },
                      { unit: "Unit 302 • Room", amount: "NPR 12,480" },
                    ].map((row) => (
                      <div key={row.unit} className="flex items-center justify-between text-xs py-1.5 border-t border-[#E2E8F0]">
                        <span className="text-[#101828] font-medium">{row.unit}</span>
                        <span className="font-bold text-[#16A34A] tabular-nums">{row.amount}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Benefits */}
        <section className="max-w-7xl mx-auto px-5 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">Why Property Owners Switch</p>
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-[#101828] leading-tight">
                Spend Less Time Managing Rent. More Time Growing Your Business.
              </h2>
              <p className="text-[#475569] leading-relaxed">
                Replace scattered notebooks, calculation errors, and payment confusion with one calm, reliable system built specifically for Nepal.
              </p>
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {BENEFITS.map((b) => (
                <div key={b} className="rounded-xl border border-[#E2E8F0] bg-white p-5 flex items-start gap-3 shadow-sm">
                  <CheckCircle2 className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
                  <p className="text-sm font-medium text-[#101828]">{b}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Product Tour */}
        <section id="product-tour" className="border-y border-[#E2E8F0] bg-[#F0F9F7] py-20">
          <div className="max-w-7xl mx-auto px-5 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">Interactive Product Tour</p>
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-[#101828]">
                Everything You Need, Built Into One Workspace
              </h2>
            </div>
            <ProductTour />
          </div>
        </section>

        {/* Features Bento Grid */}
        <section id="features" className="max-w-7xl mx-auto px-5 py-20 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">Platform Features</p>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-[#101828]">
              Complete Rental Management From Move-In to Checkout
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {BENTO_FEATURES.map((f) => (
              <div key={f.title} className="rounded-2xl border border-[#E2E8F0] bg-white p-6 hover:border-[#14B8A6] transition-colors shadow-sm">
                <div className="w-11 h-11 rounded-xl bg-[#F0F9F7] flex items-center justify-center text-[#0F766E] mb-4">
                  <f.icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base text-[#101828] mb-2">{f.title}</h3>
                <p className="text-sm text-[#475569] leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Fonepay Showcase */}
        <section className="bg-[#F0F9F7] border-y border-[#CCFBF1] text-[#101828] py-20">
          <div className="max-w-7xl mx-auto px-5 space-y-10">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">Direct Owner Payments</p>
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
                Collect Rent Directly Into Your Account.
              </h2>
              <p className="text-[#475569] leading-relaxed">
                Simplify rent collection using your own Fonepay QR. Your tenants pay through supported banking apps while you verify and organize every receipt cleanly.
              </p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {FONEPAY_STEPS.map((step, i) => (
                <div key={step} className="rounded-xl bg-white border border-[#E2E8F0] p-4 space-y-2 shadow-sm">
                  <span className="inline-flex w-7 h-7 rounded-lg bg-[#0F766E] text-white text-xs font-bold items-center justify-center">
                    {i + 1}
                  </span>
                  <p className="text-xs font-medium text-[#334155] leading-snug">{step}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Solutions */}
        <section id="solutions" className="max-w-7xl mx-auto px-5 py-20 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">Solutions</p>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-[#101828]">
              Built for Every Type of Rental Business.
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {SOLUTIONS.map((s) => (
              <div key={s.title} className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-3 shadow-sm">
                <span className="w-10 h-10 rounded-xl bg-[#CCFBF1] flex items-center justify-center text-[#0F766E]">
                  <s.icon className="w-5 h-5" />
                </span>
                <h3 className="font-bold text-lg text-[#101828]">{s.title}</h3>
                <p className="text-sm text-[#475569] leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section className="border-y border-[#E2E8F0] bg-white py-20">
          <div className="max-w-7xl mx-auto px-5 space-y-12">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">How It Works</p>
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-[#101828]">
                Start Managing Your Rentals in 5 Simple Steps
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-5">
              {HOW_IT_WORKS.map((item) => (
                <div key={item.step} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 space-y-2.5">
                  <span className="text-2xl font-extrabold text-[#0F766E]/30 tabular-nums">{item.step}</span>
                  <h3 className="font-bold text-sm text-[#101828]">{item.title}</h3>
                  <p className="text-xs text-[#475569] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Calculator */}
        <section id="calculator" className="max-w-7xl mx-auto px-5 py-20 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">Try It Live</p>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-[#101828]">
              Calculate a Sample Monthly Rent Bill
            </h2>
          </div>
          <RentCalculator />
        </section>

        {/* Pricing */}
        <section id="pricing" className="border-y border-[#E2E8F0] bg-white py-20">
          <div className="max-w-7xl mx-auto px-5 space-y-12">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">Pricing Plans</p>
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-[#101828]">
                Simple, Transparent Pricing in NPR
              </h2>
              <p className="text-[#475569]">Choose the plan that fits your rental portfolio. Upgrade anytime as you grow.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {PLANS.map((p) => (
                <div
                  key={p.name}
                  className={`rounded-2xl border p-6 flex flex-col ${
                    p.highlight
                      ? "border-[#0F766E] ring-2 ring-[#0F766E]/20 bg-[#F0F9F7]"
                      : "border-[#E2E8F0] bg-[#F8FAFC]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-lg text-[#101828]">{p.name}</h3>
                    {p.highlight && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#0F766E] text-white">Popular</span>
                    )}
                  </div>
                  <p className="mt-3 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-[#101828] tabular-nums">{p.price}</span>
                    <span className="text-xs text-[#64748B]">{p.period}</span>
                  </p>
                  <p className="text-xs text-[#64748B] mt-1 mb-5">{p.desc}</p>
                  <ul className="space-y-2.5 text-sm text-[#475569] flex-1 mb-6">
                    {p.features.map((feat) => (
                      <li key={feat} className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/register"
                    className={`text-center py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      p.highlight
                        ? "bg-[#0F766E] text-white hover:bg-[#115E59]"
                        : "border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    Get Started
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="max-w-4xl mx-auto px-5 py-20 space-y-10">
          <div className="text-center space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">Frequently Asked Questions</p>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-[#101828]">
              Clear Answers Before You Start
            </h2>
          </div>
          <FaqAccordion />
        </section>

        {/* Final CTA */}
        <section className="max-w-7xl mx-auto px-5 pb-20">
          <div className="rounded-3xl bg-[#0F766E] text-white px-6 py-14 md:p-16 text-center space-y-6 shadow-lg">
            <Clock className="w-9 h-9 mx-auto text-[#CCFBF1]" />
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight max-w-2xl mx-auto">
              Ready to Simplify Your Rental Business?
            </h2>
            <p className="text-teal-100 max-w-xl mx-auto text-sm md:text-base">
              Register as a property owner today, verify your email, and bring all your properties, tenants, bills, and payments into one organized platform.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/register" className="px-6 py-3 rounded-xl bg-white text-[#0F766E] font-bold text-sm hover:bg-[#F0F9F7] transition-colors">
                Register as Property Owner
              </Link>
              <Link href="/login" className="px-6 py-3 rounded-xl border border-white/30 text-white font-semibold text-sm hover:bg-white/10 transition-colors">
                Tenant & Owner Login
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Multi-Column Professional Footer (Zero Admin Links, Zero Tech Jargon) */}
      <footer className="bg-white text-[#475569] border-t border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-5 py-14 grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
          <div className="col-span-2 md:col-span-1 space-y-3">
            <Link href="/" className="flex items-center gap-2 font-bold text-lg text-[#101828]">
              <span className="w-8 h-8 rounded-lg bg-[#0F766E] flex items-center justify-center">
                <Building2 className="w-4 h-4 text-white" />
              </span>
              RentSathi
            </Link>
            <p className="text-xs text-[#64748B] leading-relaxed">
              Smart Rental Management, Simplified. Built for landlords, apartments, and property businesses across Nepal.
            </p>
          </div>
          <div className="space-y-2.5">
            <p className="font-semibold text-[#101828] text-xs uppercase tracking-wider">Product</p>
            <ul className="space-y-2 text-xs text-[#64748B]">
              <li><a href="#features" className="hover:text-[#0F766E]">Features</a></li>
              <li><a href="#product-tour" className="hover:text-[#0F766E]">Product Tour</a></li>
              <li><a href="#calculator" className="hover:text-[#0F766E]">Rent Calculator</a></li>
              <li><a href="#pricing" className="hover:text-[#0F766E]">Pricing</a></li>
            </ul>
          </div>
          <div className="space-y-2.5">
            <p className="font-semibold text-[#101828] text-xs uppercase tracking-wider">Solutions</p>
            <ul className="space-y-2 text-xs text-[#64748B]">
              <li><a href="#solutions" className="hover:text-[#0F766E]">Landlords</a></li>
              <li><a href="#solutions" className="hover:text-[#0F766E]">Apartments & Flats</a></li>
              <li><a href="#solutions" className="hover:text-[#0F766E]">Commercial Buildings</a></li>
              <li><Link href="/marketplace" className="hover:text-[#0F766E]">Find Rentals</Link></li>
            </ul>
          </div>
          <div className="space-y-2.5">
            <p className="font-semibold text-[#101828] text-xs uppercase tracking-wider">Access & Support</p>
            <ul className="space-y-2 text-xs text-[#64748B]">
              <li><Link href="/login" className="hover:text-[#0F766E]">Owner & Tenant Login</Link></li>
              <li><Link href="/register" className="hover:text-[#0F766E]">Owner Registration</Link></li>
              <li><Link href="/help" className="hover:text-[#0F766E]">Help Center</Link></li>
              <li><a href="#faq" className="hover:text-[#0F766E]">FAQs</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] py-5 px-5 text-center text-xs text-[#64748B]">
          © {new Date().getFullYear()} RentSathi. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
