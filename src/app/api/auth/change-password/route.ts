import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getSession,
  verifyPassword,
  hashPassword,
  signSessionToken,
  buildSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { AuditLog } from "@/models/AuditLog";
import { sendMail, buildBrandedEmailHtml } from "@/lib/email";

const changeSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
  confirmPassword: z.string().min(8).max(128),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = changeSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }
  if (parsed.data.newPassword !== parsed.data.confirmPassword) {
    return NextResponse.json({ error: "New password and confirmation do not match." }, { status: 400 });
  }
  if (parsed.data.newPassword === parsed.data.currentPassword) {
    return NextResponse.json({ error: "New password must be different from your temporary password." }, { status: 400 });
  }

  await connectDB();
  const user = await User.findById(session.userId).select("+passwordHash");
  if (!user) return NextResponse.json({ error: "Account not found." }, { status: 404 });

  if (user.temporaryCredentialExpiresAt && user.temporaryCredentialExpiresAt.getTime() < Date.now() && user.mustChangePassword) {
    return NextResponse.json({ error: "Temporary password has expired. Contact RentSathi Support." }, { status: 403 });
  }

  const ok = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
  if (!ok) {
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
  }

  user.passwordHash = await hashPassword(parsed.data.newPassword);
  user.mustChangePassword = false;
  user.passwordChangedAt = new Date();
  user.temporaryCredentialExpiresAt = undefined;
  await user.save();

  await AuditLog.create({
    organizationId: user.organizationId,
    actorId: user._id,
    actorEmail: user.email,
    action: "PASSWORD_CHANGED",
    resource: "User",
    resourceId: String(user._id),
  });

  await sendMail({
    to: user.email,
    subject: "RentSathi — Password Changed Successfully",
    html: buildBrandedEmailHtml(
      "Password Updated",
      `<p style="font-size:14px;">Dear ${user.name},</p>
       <p style="font-size:14px;">Your RentSathi account password was updated successfully. If this was not you, contact support immediately.</p>`
    ),
  });

  const maxAge = Number(process.env.SESSION_MAX_AGE_SECONDS || 604800);
  const newToken = await signSessionToken(
    {
      userId: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role,
      organizationId: user.organizationId ? String(user.organizationId) : undefined,
    },
    maxAge
  );

  const res = NextResponse.json({
    ok: true,
    redirectTo: user.role === "TENANT" ? "/tenant" : "/dashboard",
  });
  res.cookies.set(SESSION_COOKIE_NAME, newToken, buildSessionCookieOptions(process.env.NODE_ENV === "production", maxAge));
  return res;
}
