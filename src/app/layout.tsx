import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RentSathi — Manage Your Properties. Simplify Your Rentals.",
  description:
    "Enterprise rent management, property accounting, automated billing, electricity tracking, Fonepay payments, and tenant portal built for Nepal.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground font-sans">{children}</body>
    </html>
  );
}
