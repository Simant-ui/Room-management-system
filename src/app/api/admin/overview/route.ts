import { NextResponse } from "next/server";
import os from "os";
import { getAdminSession } from "@/lib/auth";
import { connectDB, checkMongoHealth } from "@/lib/db";
import { checkRedisHealth } from "@/lib/redis";
import { User } from "@/models/User";
import { Organization } from "@/models/Organization";
import { Property } from "@/models/Property";
import { RentalUnit } from "@/models/RentalUnit";
import { Tenant } from "@/models/Tenant";
import { Invoice } from "@/models/Invoice";
import { Payment } from "@/models/Payment";
import { PaymentVerification } from "@/models/PaymentVerification";
import { MaintenanceRequest } from "@/models/MaintenanceRequest";
import { SupportTicket } from "@/models/SupportTicket";
import { AuditLog } from "@/models/AuditLog";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });

  await connectDB();
  const [
    mongo,
    redis,
    roleAgg,
    orgStatusAgg,
    propertyCount,
    unitAgg,
    tenantCount,
    invoiceCount,
    rentalPaymentsAgg,
    pendingVerifications,
    pendingMaintenance,
    openTickets,
    recentAudit,
  ] = await Promise.all([
    checkMongoHealth(),
    checkRedisHealth(),
    User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
    Organization.aggregate([{ $group: { _id: "$subscriptionStatus", count: { $sum: 1 } } }]),
    Property.countDocuments(),
    RentalUnit.aggregate([{ $group: { _id: "$occupancyStatus", count: { $sum: 1 } } }]),
    Tenant.countDocuments({ status: "ACTIVE" }),
    Invoice.countDocuments(),
    Payment.aggregate([{ $group: { _id: null, tracked: { $sum: "$amount" }, count: { $sum: 1 } } }]),
    PaymentVerification.countDocuments({ status: "PENDING_VERIFICATION" }),
    MaintenanceRequest.countDocuments({ status: { $in: ["OPEN", "IN_PROGRESS"] } }),
    SupportTicket.countDocuments({ status: { $in: ["OPEN", "ASSIGNED", "IN_PROGRESS"] } }),
    AuditLog.find({}).sort({ createdAt: -1 }).limit(10).lean(),
  ]);

  const roleMap: Record<string, number> = {};
  for (const r of roleAgg) roleMap[r._id] = r.count;

  const subMap: Record<string, number> = {};
  for (const s of orgStatusAgg) subMap[s._id] = s.count;

  const unitMap: Record<string, number> = {};
  for (const u of unitAgg) unitMap[u._id] = u.count;

  const totalUsers = Object.values(roleMap).reduce((a, b) => a + b, 0);
  const totalOrgs = Object.values(subMap).reduce((a, b) => a + b, 0);
  const totalUnits = Object.values(unitMap).reduce((a, b) => a + b, 0);

  const totalMem = os.totalmem();
  const freeMem = os.freemem();

  return NextResponse.json(
    {
      kpis: {
        totalUsers,
        owners: roleMap.OWNER || 0,
        managers: roleMap.MANAGER || 0,
        tenants: roleMap.TENANT || 0,
        superAdmins: roleMap.SUPER_ADMIN || 0,
        totalOrganizations: totalOrgs,
        activeSubs: subMap.ACTIVE || 0,
        trialSubs: subMap.TRIAL || 0,
        suspendedOrgs: subMap.SUSPENDED || 0,
        properties: propertyCount,
        totalUnits,
        occupiedUnits: unitMap.OCCUPIED || 0,
        vacantUnits: unitMap.VACANT || 0,
        activeTenants: tenantCount,
        invoices: invoiceCount,
        rentalPaymentsTrackedNpr: rentalPaymentsAgg[0]?.tracked || 0,
        rentalPaymentCount: rentalPaymentsAgg[0]?.count || 0,
        pendingVerifications,
        pendingMaintenance,
        openTickets,
      },
      roleChart: Object.entries(roleMap).map(([name, value]) => ({ name, value })),
      health: {
        mongodb: mongo,
        redis,
        cpus: os.cpus().length,
        memoryUsagePercent: Number((((totalMem - freeMem) / totalMem) * 100).toFixed(1)),
        usedMemoryMb: Math.round((totalMem - freeMem) / (1024 * 1024)),
        totalMemoryMb: Math.round(totalMem / (1024 * 1024)),
        uptimeSeconds: Math.round(os.uptime()),
      },
      recentAudit,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
