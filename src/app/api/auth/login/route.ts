import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { AuditLog } from "@/models/AuditLog";
import {
  verifyPassword,
  signSessionToken,
  buildSessionCookieOptions,
  SESSION_COOKIE_NAME,
  ADMIN_SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { loginSchema } from "@/lib/billing";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = await checkRateLimit(`login:${ip}`, 15, 300);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many login attempts. Please wait 5 minutes." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email or password format" }, { status: 400 });
    }

    await connectDB();
    const user = await User.findOne({ email: parsed.data.email.toLowerCase(), isActive: true }).select(
      "+passwordHash"
    );

    if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    user.lastLoginAt = new Date();
    await user.save();

    await AuditLog.create({
      organizationId: user.organizationId,
      actorId: user._id,
      actorEmail: user.email,
      action: "USER_LOGIN",
      resource: "User",
      resourceId: String(user._id),
      ipAddress: ip,
    });

    const isSuperAdmin = user.role === "SUPER_ADMIN";
    const maxAge = isSuperAdmin
      ? Number(process.env.ADMIN_SESSION_MAX_AGE_SECONDS || 28800)
      : Number(process.env.SESSION_MAX_AGE_SECONDS || 604800);

    const token = await signSessionToken(
      {
        userId: String(user._id),
        email: user.email,
        name: user.name,
        role: user.role,
        organizationId: user.organizationId ? String(user.organizationId) : undefined,
      },
      maxAge
    );

    const cookieName = isSuperAdmin ? ADMIN_SESSION_COOKIE_NAME : SESSION_COOKIE_NAME;
    const res = NextResponse.json({
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        organizationId: user.organizationId ? String(user.organizationId) : undefined,
      },
    });
    res.cookies.set(cookieName, token, buildSessionCookieOptions(process.env.NODE_ENV === "production", maxAge));
    return res;
  } catch (err) {
    console.error("[Login]", err);
    const msg = err instanceof Error ? err.message : "";
    if (
      msg.includes("ECONNREFUSED") ||
      msg.includes("Server selection timed out") ||
      msg.includes("buffering timed out") ||
      msg.includes("querySrv") ||
      msg.includes("ENOTFOUND") ||
      msg.includes("YOUR_CLUSTER_HOST") ||
      msg.includes("Invalid scheme") ||
      msg.includes("URI")
    ) {
      return NextResponse.json(
        {
          error: `MongoDB connection error: ${msg.slice(0, 140)}`,
        },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}
