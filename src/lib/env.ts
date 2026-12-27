import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_NAME: z.string().default("RentSathi"),
  APP_URL: z.string().default("http://localhost:3000"),
  APP_DOMAIN: z.string().default("localhost"),
  TZ: z.string().default("Asia/Kathmandu"),
  MONGODB_URI: z.string().min(1).default("mongodb://localhost:27017/rentsathi"),
  MONGODB_DATABASE: z.string().default("rentsathi"),
  REDIS_URL: z.string().default("redis://localhost:6379/0"),
  AUTH_SECRET: z.string().min(16).default("dev-only-secret-change-in-production-32"),
  STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
  STORAGE_PATH: z.string().default("./storage"),
  MAX_UPLOAD_SIZE_MB: z.coerce.number().positive().default(20),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().optional(),
  SMTP_SECURE: z.string().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  EMAIL_FROM: z.string().default("RentSathi <noreply@rentsathi.com>"),
  TRUSTED_PROXY_IPS: z.string().optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
    if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
      throw new Error("Environment validation failed. Check required production variables.");
    }
    cachedEnv = serverEnvSchema.parse({});
    return cachedEnv;
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

export function validateProductionEnv(): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  if (process.env.NODE_ENV === "production") {
    if (!process.env.MONGODB_URI || process.env.MONGODB_URI.includes("localhost")) {
      errors.push("MONGODB_URI must point to the internal MongoDB service hostname, not localhost.");
    }
    if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32 || process.env.AUTH_SECRET.includes("CHANGE_ME")) {
      errors.push("AUTH_SECRET must be a strong random string of at least 32 characters.");
    }
    if (!process.env.REDIS_URL || process.env.REDIS_URL.includes("CHANGE_ME")) {
      errors.push("REDIS_URL must be configured with authentication.");
    }
  }
  return { ok: errors.length === 0, errors };
}
