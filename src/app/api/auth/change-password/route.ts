import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getSession,
  verifyPassword,
  hashPassword,
  SESSION_COOKIE_NAME,
  ADMIN_SESSION_COOKIE_NAME,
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
    return NextResponse.json({ error: "New password must be at least 8 characters." }, { status: 400 });
  }
  if (parsed.data.newPassword !== parsed.data.confirmPassword) {
    return NextResponse.json({ error: "New password and confirmation do not match." }, { status: 400 });
  }
  if (parsed.data.newPassword === parsed.data.currentPassword) {
    return NextResponse.json(
      { error: "New password must be different from your current password." },
      { status: 400 }
    );
  }

  await connectDB();
  const user = await User.findById(session.userId).select("+passwordHash");
  if (!user) return NextResponse.json({ error: "Account not found." }, { status: 404 });

  if (
    user.temporaryCredentialExpiresAt &&
    user.temporaryCredentialExpiresAt.getTime() < Date.now() &&
    user.mustChangePassword
  ) {
    return NextResponse.json(
      { error: "Your temporary password has expired. Please contact RentSathi Support." },
      { status: 403 }
    );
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
    subject: "RentSathi — Your Password Has Been Changed Successfully",
    html: buildBrandedEmailHtml(
      "Password Changed Successfully",
      `<p style="font-size:14px;">Dear ${user.name},</p>
       <p style="font-size:14px;">Your RentSathi account password has been changed successfully.</p>
       <p style="font-size:14px;">You can now sign in using your registered email address and your new password.</p>
       <p style="font-size:12px;color:#64748B;">If you did not perform this action, please contact RentSathi support immediately.</p>`
    ),
  });

  // Mandatory security requirement: revoke active session and force re-login with new password
  const loginRedirect =
    user.role === "TENANT" ? "/tenant/login?passwordChanged=1" : "/owner/login?passwordChanged=1";

  const res = NextResponse.json({
    ok: true,
    redirectTo: loginRedirect,
    message:
      "Your password has been changed successfully. Please sign in again using your registered email address and new password.",
  });

  const cookieClearOpts = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
  };
  res.cookies.set(SESSION_COOKIE_NAME, "", cookieClearOpts);
  res.cookies.set(ADMIN_SESSION_COOKIE_NAME, "", cookieClearOpts);
  return res;
}
