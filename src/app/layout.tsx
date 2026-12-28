import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RentSathi — Your Properties. Your Tenants. One Powerful Platform.",
  description:
    "Smart rental management and property accounting built for Nepal. Manage properties, automate monthly rent & electricity bills, collect rent directly via Fonepay, and organize your finances.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground font-sans">{children}</body>
    </html>
  );
}
