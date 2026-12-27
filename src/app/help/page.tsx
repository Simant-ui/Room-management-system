import Link from "next/link";

export default function HelpPage() {
  return (
    <div className="min-h-screen max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">RentSathi Help Center</h1>
        <Link href="/" className="px-4 py-2 rounded-lg border bg-card text-sm font-medium">Back Home</Link>
      </div>
      <div className="rounded-xl border bg-card p-6 space-y-4 text-sm text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">Self-Hosted VPS Deployment</h2>
        <p>Refer to <code>docs/DEPLOYMENT.md</code> in the repository for step-by-step Ubuntu 24.04 LTS setup, Cloudflare Full (Strict) SSL, automated backups, and disaster recovery instructions.</p>
      </div>
    </div>
  );
}
