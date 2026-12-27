import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Organization } from "@/models/Organization";
import { User } from "@/models/User";
import { AuditLog } from "@/models/AuditLog";
import { hashPassword, signSessionToken, buildSessionCookieOptions, SESSION_COOKIE_NAME } from "@/lib/auth";
import { registerSchema } from "@/lib/billing";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = await checkRateLimit(`register:${ip}`, 10, 300);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many registration attempts. Try again later." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
    }

    await connectDB();

    const existing = await User.findOne({ email: parsed.data.email.toLowerCase() }).lean();
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const baseSlug = parsed.data.organizationName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40);
    const slug = `${baseSlug || "org"}-${Date.now().toString(36)}`;

    const org = await Organization.create({
      name: parsed.data.organizationName,
      slug,
      plan: "FREE",
      subscriptionStatus: "TRIAL",
      subscriptionEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      billingTimezone: "Asia/Kathmandu",
    });

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await User.create({
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      passwordHash,
      phone: parsed.data.phone,
      role: "OWNER",
      organizationId: org._id,
    });

    await AuditLog.create({
      organizationId: org._id,
      actorId: user._id,
      actorEmail: user.email,
      action: "USER_REGISTERED",
      resource: "User",
      resourceId: String(user._id),
      ipAddress: ip,
    });

    const maxAge = Number(process.env.SESSION_MAX_AGE_SECONDS || 604800);
    const token = await signSessionToken(
      {
        userId: String(user._id),
        email: user.email,
        name: user.name,
        role: user.role,
        organizationId: String(org._id),
      },
      maxAge
    );

    const res = NextResponse.json(
      {
        user: {
          id: String(user._id),
          name: user.name,
          email: user.email,
          role: user.role,
          organizationId: String(org._id),
        },
      },
      { status: 201 }
    );
    res.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      buildSessionCookieOptions(process.env.NODE_ENV === "production", maxAge)
    );
    return res;
  } catch (err) {
    console.error("[Register]", err);
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("ECONNREFUSED") || msg.includes("Server selection timed out") || msg.includes("buffering timed out")) {
      return NextResponse.json(
        { error: "Database is not reachable. Please start MongoDB (docker compose up -d) and try again." },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
