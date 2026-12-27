import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Organization } from "@/models/Organization";
import { Property } from "@/models/Property";
import { RentalUnit } from "@/models/RentalUnit";
import { Tenant } from "@/models/Tenant";
import { User } from "@/models/User";
import { calculateRemainingDays } from "@/services/entitlements";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });

  await connectDB();
  const [orgs, propAgg, unitAgg, tenantAgg, userAgg] = await Promise.all([
    Organization.find({}).sort({ createdAt: -1 }).lean(),
    Property.aggregate([{ $group: { _id: "$organizationId", count: { $sum: 1 } } }]),
    RentalUnit.aggregate([{ $group: { _id: "$organizationId", count: { $sum: 1 } } }]),
    Tenant.aggregate([{ $match: { status: "ACTIVE" } }, { $group: { _id: "$organizationId", count: { $sum: 1 } } }]),
    User.aggregate([{ $group: { _id: "$organizationId", count: { $sum: 1 } } }]),
  ]);

  const toMap = (arr: Array<{ _id: unknown; count: number }>) => {
    const m: Record<string, number> = {};
    for (const row of arr) if (row._id) m[String(row._id)] = row.count;
    return m;
  };

  const propMap = toMap(propAgg);
  const unitMap = toMap(unitAgg);
  const tenantMap = toMap(tenantAgg);
  const userMap = toMap(userAgg);

  const items = orgs.map((org) => {
    const id = String(org._id);
    const remainingDays = calculateRemainingDays(
      org.subscriptionEndsAt,
      org.trialRemainingDaysOnPause,
      org.subscriptionStatus
    );
    return {
      ...org,
      remainingDays,
      usage: {
        properties: propMap[id] || 0,
        units: unitMap[id] || 0,
        tenants: tenantMap[id] || 0,
        users: userMap[id] || 0,
      },
    };
  });

  const summary = {
    totalOrgs: items.length,
    activeTrials: items.filter((o) => o.subscriptionStatus === "TRIAL").length,
    expiringIn7Days: items.filter(
      (o) =>
        (o.subscriptionStatus === "TRIAL" || o.subscriptionStatus === "ACTIVE") &&
        typeof o.remainingDays === "number" &&
        o.remainingDays <= 7 &&
        o.remainingDays >= 0
    ).length,
    activePaid: items.filter((o) => o.subscriptionStatus === "ACTIVE").length,
    lifetimeOrComp: items.filter(
      (o) => o.isLifetime || o.isComplimentary || o.subscriptionStatus === "LIFETIME" || o.subscriptionStatus === "COMPLIMENTARY"
    ).length,
    suspended: items.filter((o) => o.organizationStatus === "SUSPENDED").length,
  };

  return NextResponse.json({ items, summary }, { headers: { "Cache-Control": "no-store" } });
}
