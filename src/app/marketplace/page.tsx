import Link from "next/link";

export default function MarketplacePage() {
  return (
    <div className="min-h-screen max-w-5xl mx-auto p-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Rental Marketplace</h1>
          <p className="text-sm text-muted-foreground">Verified properties listed directly by RentSathi landlords.</p>
        </div>
        <Link href="/" className="px-4 py-2 rounded-lg border bg-card text-sm font-medium">Back Home</Link>
      </div>
      <div className="rounded-xl border bg-card p-8 text-center text-muted-foreground">
        Listings are fetched dynamically from <code className="bg-muted px-1.5 py-0.5 rounded">GET /api/marketplace</code> once properties are published with <code className="bg-muted px-1.5 py-0.5 rounded">isListedOnMarketplace: true</code>.
      </div>
    </div>
  );
}
