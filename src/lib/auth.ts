import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { getEnv } from "./env";

export const SESSION_COOKIE_NAME = "__rs_session";
export const ADMIN_SESSION_COOKIE_NAME = "__rs_admin_session";

export type UserRole = "SUPER_ADMIN" | "OWNER" | "MANAGER" | "TENANT";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  organizationId?: string;
}

function getSecretKey(): Uint8Array {
  return new TextEncoder().encode(getEnv().AUTH_SECRET);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signSessionToken(payload: SessionPayload, maxAgeSeconds = 604800): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${maxAgeSeconds}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (!payload.userId || !payload.email || !payload.role) return null;
    return {
      userId: String(payload.userId),
      email: String(payload.email),
      name: String(payload.name ?? ""),
      role: payload.role as UserRole,
      organizationId: payload.organizationId ? String(payload.organizationId) : undefined,
    };
  } catch {
    return null;
  }
}

export async function getSession(preferAdmin = false): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const cookieName = preferAdmin ? ADMIN_SESSION_COOKIE_NAME : SESSION_COOKIE_NAME;
  const token = cookieStore.get(cookieName)?.value ?? cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function getAdminSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = await verifySessionToken(token);
  if (!payload || payload.role !== "SUPER_ADMIN") return null;
  return payload;
}

export function buildSessionCookieOptions(isProduction: boolean, maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax" as const,
    path: "/",
    maxAge: maxAgeSeconds,
    // Host-only cookie by default: no Domain attribute set.
  };
}
