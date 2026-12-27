import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { SubscriptionPlan } from "@/models/SubscriptionPlan";

const DEFAULT_PLANS = [
  {
    code: "FREE",
    name: "Free Plan",
    monthlyPriceNpr: 0,
    annualPriceNpr: 0,
    maxUnits: 3,
    maxProperties: 1,
    maxStaff: 1,
    features: ["Up to 3 rental units", "Basic tenant management", "Basic rent billing"],
    sortOrder: 1,
  },
  {
    code: "STARTER",
    name: "Starter Plan",
    monthlyPriceNpr: 299,
    annualPriceNpr: 2990,
    maxUnits: 10,
    maxProperties: 2,
    maxStaff: 2,
    features: ["Up to 10 rental units", "Automatic rent billing", "PDF invoices", "Payment tracking"],
    sortOrder: 2,
  },
  {
    code: "PROFESSIONAL",
    name: "Professional Plan",
    monthlyPriceNpr: 799,
    annualPriceNpr: 7990,
    maxUnits: 50,
    maxProperties: 10,
    maxStaff: 10,
    features: ["Up to 50 rental units", "Tenant portal", "Utility management", "Accounting reports"],
    sortOrder: 3,
  },
  {
    code: "BUSINESS",
    name: "Business Plan",
    monthlyPriceNpr: 1499,
    annualPriceNpr: 14990,
    maxUnits: -1,
    maxProperties: -1,
    maxStaff: -1,
    features: ["Unlimited rental units", "Multiple properties", "Staff permissions", "Advanced accounting"],
    sortOrder: 4,
  },
];

export async function GET() {
  await connectDB();
  let plans = await SubscriptionPlan.find({}).sort({ sortOrder: 1 }).lean();
  if (plans.length === 0) {
    await SubscriptionPlan.insertMany(DEFAULT_PLANS);
    plans = await SubscriptionPlan.find({}).sort({ sortOrder: 1 }).lean();
  }
  return NextResponse.json({ items: plans });
}

const planSchema = z.object({
  code: z.string().min(2).max(30),
  name: z.string().min(2).max(80),
  monthlyPriceNpr: z.coerce.number().min(0),
  annualPriceNpr: z.coerce.number().min(0),
  maxUnits: z.coerce.number().int(),
  maxProperties: z.coerce.number().int(),
  maxStaff: z.coerce.number().int(),
  features: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
});

export async function POST(req: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });

  const parsed = planSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid plan data" }, { status: 400 });

  await connectDB();
  const plan = await SubscriptionPlan.findOneAndUpdate(
    { code: parsed.data.code.toUpperCase() },
    { $set: { ...parsed.data, code: parsed.data.code.toUpperCase() } },
    { upsert: true, new: true }
  );

  return NextResponse.json({ plan });
}
