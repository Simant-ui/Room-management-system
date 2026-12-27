import { NextResponse } from "next/server";
import os from "os";
import { getAdminSession } from "@/lib/auth";
import { connectDB, checkMongoHealth } from "@/lib/db";
import { checkRedisHealth } from "@/lib/redis";
import { Organization } from "@/models/Organization";
import { User } from "@/models/User";
import { Property } from "@/models/Property";
import { Invoice } from "@/models/Invoice";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });
  }

  await connectDB();
  const [mongo, redis, orgCount, userCount, propertyCount, invoiceCount] = await Promise.all([
    checkMongoHealth(),
    checkRedisHealth(),
    Organization.countDocuments(),
    User.countDocuments(),
    Property.countDocuments(),
    Invoice.countDocuments(),
  ]);

  const totalMem = os.totalmem();
  const freeMem = os.freemem();

  return NextResponse.json(
    {
      status: mongo.ok && redis.ok ? "healthy" : "degraded",
      timezone: process.env.TZ || "Asia/Kathmandu",
      services: { mongodb: mongo, redis },
      system: {
        platform: os.platform(),
        arch: os.arch(),
        cpus: os.cpus().length,
        loadAvg: os.loadavg(),
        uptimeSeconds: Math.round(os.uptime()),
        totalMemoryMb: Math.round(totalMem / (1024 * 1024)),
        usedMemoryMb: Math.round((totalMem - freeMem) / (1024 * 1024)),
        memoryUsagePercent: Number((((totalMem - freeMem) / totalMem) * 100).toFixed(1)),
      },
      metrics: {
        organizations: orgCount,
        users: userCount,
        properties: propertyCount,
        invoices: invoiceCount,
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
