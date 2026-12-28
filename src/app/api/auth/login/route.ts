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
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = await checkRateLimit(`login:${ip}`, 15, 300);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many login attempts. Please wait 5 minutes." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const identifier = String(body.email || body.username || "").trim();
    const password = String(body.password || "");
    if (!identifier || !password) {
      return NextResponse.json({ error: "Please enter your email/username and password." }, { status: 400 });
    }

    await connectDB();
    const user = await User.findOne({
      isActive: true,
      $or: [
        { email: identifier.toLowerCase() },
        { username: identifier.toUpperCase() },
      ],
    }).select("+passwordHash");

    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
    }

    const expectedRole = body.expectedRole ? String(body.expectedRole).toUpperCase() : "";
    if (expectedRole === "SUPER_ADMIN" && user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
    }
    if (expectedRole === "OWNER" && !["OWNER", "MANAGER"].includes(user.role)) {
      return NextResponse.json(
        { error: "This account is not a Property Owner account. Please use the correct login page." },
        { status: 403 }
      );
    }
    if (expectedRole === "TENANT" && user.role !== "TENANT") {
      return NextResponse.json(
        { error: "This account is not a Tenant account. Please use Property Owner Login." },
        { status: 403 }
      );
    }

    if (user.mustChangePassword && user.temporaryCredentialExpiresAt && user.temporaryCredentialExpiresAt.getTime() < Date.now()) {
      return NextResponse.json(
        { error: "Your temporary password has expired. Please contact RentSathi support for a new credential." },
        { status: 403 }
      );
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
    const redirectTo = user.mustChangePassword
      ? "/change-password"
      : isSuperAdmin
        ? "/admin/dashboard"
        : user.role === "TENANT"
          ? "/tenant/dashboard"
          : "/owner/dashboard";
    const res = NextResponse.json({
      redirectTo,
      mustChangePassword: Boolean(user.mustChangePassword),
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        username: user.username,
        role: user.role,
        organizationId: user.organizationId ? String(user.organizationId) : undefined,
      },
    });
    const forwardedProto = req.headers.get("x-forwarded-proto") || "";
    const isHttps = forwardedProto.includes("https") || req.url.startsWith("https://");
    res.cookies.set(cookieName, token, buildSessionCookieOptions(isHttps, maxAge));
    return res;
  } catch (err) {
    console.error("[Login]", err);
    const msg = err instanceof Error ? err.message : "";
    if (
      msg.includes("Could not connect to any servers") ||
      msg.includes("whitelist")
    ) {
      return NextResponse.json(
        {
          error:
            "Database is unreachable from this network. If using MongoDB Atlas locally, add your current IP in Atlas Network Access.",
        },
        { status: 503 }
      );
    }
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
          error: "Database service is temporarily unavailable. Please try again in a moment.",
        },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}
