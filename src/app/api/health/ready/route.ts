import { NextResponse } from "next/server";
import { checkMongoHealth } from "@/lib/db";
import { checkRedisHealth } from "@/lib/redis";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const [mongo, redis] = await Promise.all([checkMongoHealth(), checkRedisHealth()]);
  const ready = mongo.ok && redis.ok;

  const admin = await getAdminSession();
  if (!admin) {
    // Minimal public response without leaking infrastructure details
    return NextResponse.json(
      { status: ready ? "ready" : "degraded" },
      { status: ready ? 200 : 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    {
      status: ready ? "ready" : "degraded",
      timestamp: new Date().toISOString(),
      checks: {
        mongodb: mongo,
        redis: redis,
      },
      uptimeSeconds: Math.round(process.uptime()),
      memoryMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
    },
    { status: ready ? 200 : 503, headers: { "Cache-Control": "no-store" } }
  );
}
