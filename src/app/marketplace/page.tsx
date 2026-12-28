"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PublicHeader } from "@/components/PublicHeader";
import {
  Search,
  MapPin,
  Heart,
  Share2,
  Building2,
  BedDouble,
  Bath,
  ShieldCheck,
  Star,
  RefreshCw,
  ArrowRight,
  RotateCcw,
} from "lucide-react";

interface PublicListing {
  _id: string;
  slug: string;
  title: string;
  category: string;
  monthlyRent: number;
  securityDeposit: number;
  negotiable: boolean;
  district: string;
  localArea?: string;
  publicAddress: string;
  bedrooms: number;
  bathrooms: number;
  furnishing: string;
  facilities: string[];
  coverImage: string | null;
  isVerified: boolean;
  isFeatured: boolean;
  viewsCount: number;
}

const CATEGORY_PILLS = [
  { key: "", label: "All Types" },
  { key: "FLAT", label: "Flats" },
  { key: "APARTMENT", label: "Apartments" },
  { key: "SINGLE_ROOM", label: "Rooms" },
  { key: "HOUSE", label: "Houses" },
  { key: "SHOP", label: "Shops" },
  { key: "OFFICE", label: "Offices" },
  { key: "HOSTEL", label: "Hostels" },
];

function fmtNpr(amount: number) {
  return `NPR ${Number(amount || 0).toLocaleString("en-IN")}`;
}

export default function MarketplacePage() {
  const [items, setItems] = useState<PublicListing[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savedIds, setSavedIds] = useState<string[]>([]);

  const [q, setQ] = useState("");
  const [district, setDistrict] = useState("");
  const [category, setCategory] = useState("");
  const [furnishing, setFurnishing] = useState("");
  const [minRent, setMinRent] = useState("");
  const [maxRent, setMaxRent] = useState("");
  const [sort, setSort] = useState("newest");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("rentsathi_saved_listings");
      if (raw) setSavedIds(JSON.parse(raw));
    } catch {}
  }, []);

  async function fetchListings() {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (district) params.set("district", district);
      if (category) params.set("category", category);
      if (furnishing) params.set("furnishing", furnishing);
      if (minRent) params.set("minRent", minRent);
      if (maxRent) params.set("maxRent", maxRent);
      if (sort) params.set("sort", sort);

      const res = await fetch(`/api/marketplace?${params.toString()}`);
      if (!res.ok) throw new Error("fetch_failed");
      const data = await res.json();
      setItems(data.items || []);
      setTotal(data.total || 0);
      setDistricts(data.districts || []);
    } catch {
      setError("We couldn't load the properties right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchListings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, district, furnishing, sort]);

  function resetFilters() {
    setQ("");
    setDistrict("");
    setCategory("");
    setFurnishing("");
    setMinRent("");
    setMaxRent("");
    setSort("newest");
    setTimeout(() => void fetchListings(), 0);
  }

  function toggleSave(id: string) {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem("rentsathi_saved_listings", JSON.stringify(next));
      } catch {}
      return next;
    });
  }

  async function shareListing(slug: string, title: string) {
    const url = `${window.location.origin}/marketplace/${slug}`;
    if (navigator.share) {
      await navigator.share({ title, url }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(url).catch(() => {});
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#101828]">
      <PublicHeader />

      {/* Light Soft-Teal Hero Search Section */}
      <section className="bg-gradient-to-br from-[#F0F9F7] via-white to-[#E6F7F4] border-b border-[#CCFBF1] py-14 px-5">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2.5">
              <span className="inline-block px-3 py-1 rounded-full bg-[#CCFBF1] border border-[#99F6E4] text-[#0F766E] text-xs font-semibold">
                RentSathi Rental Marketplace
              </span>
              <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight leading-tight text-[#101828]">
                Find a Place You&apos;ll Love to Call Home.
              </h1>
              <p className="text-[#475569] text-sm md:text-base">
                Discover rooms, apartments, houses, shops, offices, and commercial rental spaces across Nepal.
              </p>
            </div>
            <Link
              href="/owner/login"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-[#0F766E] text-[#0F766E] text-sm font-semibold hover:bg-[#F0F9F7] shrink-0"
            >
              List Your Property <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void fetchListings();
            }}
            className="rounded-2xl bg-white border border-[#E2E8F0] p-3 grid grid-cols-1 md:grid-cols-12 gap-2.5 shadow-lg shadow-[#0F766E]/5"
          >
            <div className="md:col-span-4 flex items-center gap-2 rounded-xl border border-[#E2E8F0] px-3 py-2.5">
              <Search className="w-4 h-4 text-[#64748B] shrink-0" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search area, building, or title..."
                className="w-full text-sm outline-none bg-transparent"
              />
            </div>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="md:col-span-2 rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm bg-white"
            >
              <option value="">All Districts</option>
              {districts.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <input
              type="number"
              min={0}
              value={minRent}
              onChange={(e) => setMinRent(e.target.value)}
              placeholder="Min Rent (NPR)"
              className="md:col-span-2 rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm"
            />
            <input
              type="number"
              min={0}
              value={maxRent}
              onChange={(e) => setMaxRent(e.target.value)}
              placeholder="Max Rent (NPR)"
              className="md:col-span-2 rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm"
            />
            <button
              type="submit"
              className="md:col-span-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold py-2.5 px-4 transition-colors"
            >
              Search
            </button>
          </form>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-5 py-8 space-y-6">
        {/* Category Pills & Sorting */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {CATEGORY_PILLS.map((pill) => (
              <button
                key={pill.key}
                onClick={() => setCategory(pill.key)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  category === pill.key
                    ? "bg-[#0F766E] text-white border-[#0F766E]"
                    : "bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F0F9F7]"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={furnishing}
              onChange={(e) => setFurnishing(e.target.value)}
              className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium"
            >
              <option value="">Any Furnishing</option>
              <option value="UNFURNISHED">Unfurnished</option>
              <option value="SEMI_FURNISHED">Semi-Furnished</option>
              <option value="FULLY_FURNISHED">Fully Furnished</option>
            </select>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium"
            >
              <option value="newest">Newest Listings</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="views">Most Viewed</option>
            </select>
            <button
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#0F766E]"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>
        </div>

        {!loading && !error && (
          <p className="text-xs font-medium text-[#64748B]">
            Showing <span className="text-[#101828] font-semibold">{items.length}</span> of{" "}
            <span className="text-[#101828] font-semibold">{total}</span> available rental properties
          </p>
        )}

        {/* Loading Skeleton */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="rounded-2xl bg-white border border-[#E2E8F0] overflow-hidden animate-pulse">
                <div className="h-48 bg-slate-200" />
                <div className="p-5 space-y-3">
                  <div className="h-4 w-3/4 bg-slate-200 rounded" />
                  <div className="h-3 w-1/2 bg-slate-200 rounded" />
                  <div className="h-6 w-1/3 bg-slate-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl bg-white border border-red-200 p-12 text-center space-y-4">
            <p className="text-base font-semibold text-[#101828]">{error}</p>
            <button
              onClick={() => void fetchListings()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F766E] text-white text-sm font-semibold"
            >
              <RefreshCw className="w-4 h-4" /> Retry
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-14 text-center space-y-3">
            <span className="w-12 h-12 rounded-2xl bg-[#F0F9F7] text-[#0F766E] inline-flex items-center justify-center mx-auto">
              <Building2 className="w-6 h-6" />
            </span>
            <h2 className="text-xl font-bold text-[#101828]">Find your next rental space.</h2>
            <p className="text-sm text-[#64748B] max-w-md mx-auto">
              New rental properties are coming soon. Explore other locations or check back later.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                onClick={resetFilters}
                className="px-4 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm font-semibold text-[#334155]"
              >
                Reset Filters
              </button>
              <Link
                href="/owner/login"
                className="px-4 py-2 rounded-xl bg-[#0F766E] text-white text-sm font-semibold"
              >
                List Your Property
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => {
              const saved = savedIds.includes(item._id);
              return (
                <article
                  key={item._id}
                  className="rounded-2xl bg-white border border-[#E2E8F0] overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col"
                >
                  <div className="relative h-48 bg-[#F0F9F7] flex items-center justify-center overflow-hidden">
                    {item.coverImage ? (
                      <img src={item.coverImage} alt={item.title} className="w-full h-full object-cover" />
                    ) : (
                      <Building2 className="w-12 h-12 text-[#0F766E]/30" />
                    )}
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span className="px-2.5 py-1 rounded-full bg-white/95 text-[#0F766E] text-[10px] font-bold shadow-sm">
                        {item.category.replace(/_/g, " ")}
                      </span>
                      {item.isVerified && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#0F766E] text-white text-[10px] font-bold">
                          <ShieldCheck className="w-3 h-3" /> Verified
                        </span>
                      )}
                      {item.isFeatured && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-amber-400 text-[#101828] text-[10px] font-bold">
                          <Star className="w-3 h-3" /> Featured
                        </span>
                      )}
                    </div>
                    <div className="absolute top-3 right-3 flex gap-1.5">
                      <button
                        onClick={() => toggleSave(item._id)}
                        aria-label="Save property"
                        className="w-8 h-8 rounded-full bg-white/95 flex items-center justify-center shadow-sm"
                      >
                        <Heart className={`w-4 h-4 ${saved ? "fill-red-500 text-red-500" : "text-[#475569]"}`} />
                      </button>
                      <button
                        onClick={() => shareListing(item.slug, item.title)}
                        aria-label="Share property"
                        className="w-8 h-8 rounded-full bg-white/95 flex items-center justify-center shadow-sm"
                      >
                        <Share2 className="w-4 h-4 text-[#475569]" />
                      </button>
                    </div>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-1.5">
                      <h3 className="font-bold text-[#101828] line-clamp-1">{item.title}</h3>
                      <p className="text-xs text-[#64748B] flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#0F766E]" />
                        {item.localArea ? `${item.localArea}, ` : ""}{item.district}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-[#475569]">
                        <span className="inline-flex items-center gap-1"><BedDouble className="w-3.5 h-3.5" /> {item.bedrooms} Bed</span>
                        <span className="inline-flex items-center gap-1"><Bath className="w-3.5 h-3.5" /> {item.bathrooms} Bath</span>
                        <span className="text-[11px] text-[#64748B]">{item.furnishing.replace(/_/g, " ")}</span>
                      </div>
                    </div>
                    <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                      <div>
                        <p className="text-base font-extrabold text-[#0F766E] tabular-nums">{fmtNpr(item.monthlyRent)}</p>
                        <p className="text-[11px] text-[#64748B]">per month {item.negotiable ? "• Negotiable" : ""}</p>
                      </div>
                      <Link
                        href={`/marketplace/${item.slug}`}
                        className="px-3.5 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold transition-colors"
                      >
                        View Details
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <footer className="bg-white border-t border-[#E2E8F0] text-[#64748B] py-8 px-5 text-center text-xs">
        <p className="mb-2">Safety Tip: Always inspect the property and verify ownership details before making any advance payment.</p>
        <p>© {new Date().getFullYear()} RentSathi. All rights reserved.</p>
      </footer>
    </div>
  );
}
