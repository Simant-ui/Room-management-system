import Redis from "ioredis";
import { getEnv } from "./env";

declare global {
  // eslint-disable-next-line no-var
  var __rentsathiRedis: Redis | undefined;
}

export function getRedis(): Redis {
  if (global.__rentsathiRedis) {
    return global.__rentsathiRedis;
  }

  const env = getEnv();
  const client = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
    lazyConnect: true,
    connectTimeout: 1500,
    retryStrategy(times) {
      if (process.env.NODE_ENV !== "production" && times > 2) return null;
      return Math.min(times * 200, 3000);
    },
  });

  client.on("error", (err) => {
    console.error("[Redis] Connection error:", err.message);
  });

  global.__rentsathiRedis = client;
  return client;
}

export async function checkRedisHealth(): Promise<{ ok: boolean; latencyMs: number; error?: string }> {
  const start = Date.now();
  try {
    const redis = getRedis();
    if (redis.status === "wait") {
      await redis.connect();
    }
    const pong = await redis.ping();
    return { ok: pong === "PONG", latencyMs: Date.now() - start };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Date.now() - start,
      error: err instanceof Error ? err.message : "Unknown Redis error",
    };
  }
}

export async function acquireLock(key: string, ttlMs: number): Promise<string | null> {
  const redis = getRedis();
  if (redis.status === "wait") await redis.connect();
  const token = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const res = await redis.set(`lock:${key}`, token, "PX", ttlMs, "NX");
  return res === "OK" ? token : null;
}

export async function releaseLock(key: string, token: string): Promise<void> {
  const redis = getRedis();
  const script = `if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end`;
  await redis.eval(script, 1, `lock:${key}`, token);
}
