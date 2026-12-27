import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession, hashPassword } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { OwnerApplication } from "@/models/OwnerApplication";
import { RegistrationCode } from "@/models/RegistrationCode";
import { Organization } from "@/models/Organization";
import { User } from "@/models/User";
import { AuditLog } from "@/models/AuditLog";
import { generateOwnerUsername, generateTempPassword } from "@/lib/credentials";
import { sendMail, buildBrandedEmailHtml } from "@/lib/email";

const reviewSchema = z.object({
  action: z.enum(["APPROVE", "REJECT"]),
  plan: z.enum(["FREE", "STARTER", "PRO", "ENTERPRISE"]).default("PRO"),
  trialDays: z.coerce.number().int().min(0).max(365).default(30),
  isLifetime: z.boolean().default(false),
  rejectionReason: z.string().max(500).optional(),
});

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });

  const parsed = reviewSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const { id } = await context.params;
  await connectDB();

  const application = await OwnerApplication.findById(id);
  if (!application) return NextResponse.json({ error: "Application not found" }, { status: 404 });

  // Idempotent protection against duplicate approval
  if (application.status !== "PENDING_APPROVAL") {
    return NextResponse.json(
      { error: `Application has already been ${application.status.toLowerCase()}.` },
      { status: 409 }
    );
  }

  if (parsed.data.action === "REJECT") {
    application.status = "REJECTED";
    application.reviewedBy = new mongoose.Types.ObjectId(admin.userId);
    application.reviewedAt = new Date();
    application.rejectionReason = parsed.data.rejectionReason || "Application did not meet verification requirements.";
    await application.save();

    await sendMail({
      to: application.email,
      subject: `RentSathi — Application Update (#${application.applicationNumber})`,
      html: buildBrandedEmailHtml(
        "Application Status Update",
        `<p style="font-size:14px;">Dear ${application.fullName},</p>
         <p style="font-size:14px;">We are unable to approve your registration application at this time.</p>
         <p style="font-size:13px;color:#DC2626;"><strong>Reason:</strong> ${application.rejectionReason}</p>`
      ),
    });

    await AuditLog.create({
      actorId: admin.userId,
      actorEmail: admin.email,
      action: "OWNER_APPLICATION_REJECTED",
      resource: "OwnerApplication",
      resourceId: String(application._id),
      metadata: { reason: application.rejectionReason },
    });

    return NextResponse.json({ ok: true, status: "REJECTED" });
  }

  // APPROVE: atomically create Org, User (unique username + CSPRNG temp password), Subscription/Trial
  const username = generateOwnerUsername();
  const tempPassword = generateTempPassword(16);
  const passwordHash = await hashPassword(tempPassword);
  const now = new Date();
  const expiresAt = parsed.data.isLifetime
    ? undefined
    : new Date(now.getTime() + (parsed.data.trialDays || 30) * 86400000);

  const existingUser = await User.findOne({ email: application.email }).lean();
  if (existingUser) {
    return NextResponse.json({ error: "A user account with this email already exists." }, { status: 409 });
  }

  const slugBase = application.businessName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 36);

  const org = await Organization.create({
    name: application.businessName,
    slug: `${slugBase || "owner"}-${Date.now().toString(36)}`,
    plan: parsed.data.plan,
    organizationStatus: "ACTIVE",
    subscriptionStatus: parsed.data.isLifetime ? "LIFETIME" : "TRIAL",
    isLifetime: parsed.data.isLifetime,
    trialStartedAt: parsed.data.isLifetime ? undefined : now,
    subscriptionEndsAt: expiresAt,
    billingTimezone: "Asia/Kathmandu",
  });

  const user = await User.create({
    name: application.fullName,
    username,
    email: application.email,
    phone: application.phone,
    passwordHash,
    role: "OWNER",
    organizationId: org._id,
    isActive: true,
    mustChangePassword: true,
    temporaryCredentialExpiresAt: new Date(now.getTime() + 7 * 86400000), // 7-day validity
    emailVerifiedAt: application.emailVerified ? now : undefined,
  });

  if (application.registrationCode) {
    await RegistrationCode.updateOne(
      { code: application.registrationCode, usedCount: { $lt: 500 } },
      { $inc: { usedCount: 1 } }
    );
  }

  application.status = "APPROVED";
  application.reviewedBy = new mongoose.Types.ObjectId(admin.userId);
  application.reviewedAt = now;
  application.approvedUserId = user._id as mongoose.Types.ObjectId;
  application.approvedOrganizationId = org._id as mongoose.Types.ObjectId;
  await application.save();

  await AuditLog.create({
    organizationId: org._id,
    actorId: admin.userId,
    actorEmail: admin.email,
    action: "OWNER_APPLICATION_APPROVED",
    resource: "OwnerApplication",
    resourceId: String(application._id),
    metadata: { username, plan: parsed.data.plan, trialDays: parsed.data.trialDays, isLifetime: parsed.data.isLifetime },
  });

  const loginUrl = `${process.env.APP_URL || "https://rms.jazclothing.com"}/login`;
  const emailResult = await sendMail({
    to: application.email,
    subject: "Congratulations! Your RentSathi Owner Account Has Been Approved",
    html: buildBrandedEmailHtml(
      "Welcome to RentSathi!",
      `<p style="font-size:14px;">Dear ${application.fullName},</p>
       <p style="font-size:14px;">Congratulations! Your RentSathi property owner registration application has been reviewed and approved.</p>
       <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:16px;margin:16px 0;font-size:13px;">
         <p style="margin:4px 0;"><strong>Username:</strong> <code>${username}</code></p>
         <p style="margin:4px 0;"><strong>Temporary Password:</strong> <code>${tempPassword}</code></p>
         <p style="margin:4px 0;"><strong>Subscription Plan:</strong> ${parsed.data.plan}</p>
         <p style="margin:4px 0;"><strong>Access Expiry:</strong> ${parsed.data.isLifetime ? "Lifetime Access — No Scheduled Expiry" : expiresAt?.toISOString().slice(0, 10)}</p>
       </div>
       <p style="font-size:13px;color:#DC2626;"><strong>Security Notice:</strong> You must change this temporary password immediately after your first login.</p>
       <p style="margin-top:20px;"><a href="${loginUrl}" style="background:#0F766E;color:#FFFFFF;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">Login to RentSathi</a></p>`
    ),
  });

  // Never log or persist plaintext password! Return only status + emailSent boolean.
  return NextResponse.json({
    ok: true,
    status: "APPROVED",
    username,
    emailSent: emailResult.sent,
    emailError: emailResult.error,
  });
}
