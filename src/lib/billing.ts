import { z } from "zod";

export const NEPALI_MONTHS = [
  "Baisakh",
  "Jestha",
  "Ashadh",
  "Shrawan",
  "Bhadra",
  "Ashwin",
  "Kartik",
  "Mangsir",
  "Poush",
  "Magh",
  "Falgun",
  "Chaitra",
] as const;

export function getCurrentBillingPeriod(tz = "Asia/Kathmandu"): { year: number; month: number; label: string } {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(now);
  const year = Number(parts.find((p) => p.type === "year")?.value ?? now.getFullYear());
  const month = Number(parts.find((p) => p.type === "month")?.value ?? now.getMonth() + 1);
  return {
    year,
    month,
    label: `${year}-${String(month).padStart(2, "0")}`,
  };
}

export function calculateElectricityCharge(previousReading: number, currentReading: number, ratePerUnit: number) {
  if (currentReading < previousReading) {
    throw new Error("Current meter reading cannot be less than previous reading");
  }
  const units = Number((currentReading - previousReading).toFixed(2));
  const amount = Number((units * ratePerUnit).toFixed(2));
  return { units, amount };
}

export const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  organizationName: z.string().min(2).max(120),
  phone: z.string().min(7).max(20).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const propertySchema = z.object({
  name: z.string().min(2).max(120),
  address: z.string().min(3).max(250),
  city: z.string().min(2).max(80).default("Kathmandu"),
  type: z.enum(["APARTMENT", "HOUSE", "COMMERCIAL", "HOSTEL", "FLAT"]).default("APARTMENT"),
  description: z.string().max(1000).optional(),
  totalUnits: z.coerce.number().int().min(0).default(1),
  isListedOnMarketplace: z.boolean().default(false),
  monthlyRentFrom: z.coerce.number().min(0).optional(),
});

export const tenantSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().min(7).max(20),
  propertyId: z.string().min(1),
  unitNumber: z.string().min(1).max(30),
  monthlyRent: z.coerce.number().min(0),
  securityDeposit: z.coerce.number().min(0).default(0),
  electricityRatePerUnit: z.coerce.number().min(0).default(12),
  leaseStart: z.string().optional(),
  leaseEnd: z.string().optional(),
});

export const paymentSchema = z.object({
  invoiceId: z.string().min(1),
  amount: z.coerce.number().positive(),
  method: z.enum(["CASH", "BANK_TRANSFER", "ESEWA", "KHALTI", "FONEPAY", "CHEQUE"]),
  reference: z.string().max(120).optional(),
  notes: z.string().max(500).optional(),
});
