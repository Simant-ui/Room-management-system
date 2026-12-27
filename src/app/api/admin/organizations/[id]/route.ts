import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Organization } from "@/models/Organization";
import { AuditLog } from "@/models/AuditLog";

const actionSchema = z.object({
  action: z.enum([
    "GRANT_TRIAL",
    "EXTEND_TRIAL",
    "PAUSE_TRIAL",
    "RESUME_TRIAL",
    "EXPIRE_NOW",
    "SET_PLAN",
    "GRANT_LIFETIME",
    "GRANT_COMPLIMENTARY",
    "SET_ORG_STATUS",
    "SET_LIMITS",
    "SET_FEATURE_OVERRIDES",
  ]),
  days: z.coerce.number().int().min(1).max(3650).optional(),
  plan: z.enum(["FREE", "STARTER", "PRO", "ENTERPRISE"]).optional(),
  organizationStatus: z.enum(["ACTIVE", "READ_ONLY", "SUSPENDED"]).optional(),
  customLimits: z
    .object({
      maxProperties: z.coerce.number().int().min(-1).optional(),
      maxUnits: z.coerce.number().int().min(-1).optional(),
      maxStaff: z.coerce.number().int().min(-1).optional(),
    })
    .optional(),
  featureOverrides: z.record(z.boolean()).optional(),
  reason: z.string().max(500).optional(),
});

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });

  const parsed = actionSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 });
  }

  const { id } = await context.params;
  await connectDB();
  const org = await Organization.findById(id);
  if (!org) return NextResponse.json({ error: "Organization not found" }, { status: 404 });

  const prev = {
    plan: org.plan,
    organizationStatus: org.organizationStatus,
    subscriptionStatus: org.subscriptionStatus,
    subscriptionEndsAt: org.subscriptionEndsAt,
    isLifetime: org.isLifetime,
    isComplimentary: org.isComplimentary,
  };

  const d = parsed.data;
  const now = Date.now();

  switch (d.action) {
    case "GRANT_TRIAL": {
      const days = d.days || 30;
      org.subscriptionStatus = "TRIAL";
      org.trialStartedAt = new Date();
      org.trialPausedAt = undefined;
      org.trialRemainingDaysOnPause = undefined;
      org.subscriptionEndsAt = new Date(now + days * 86400000);
      org.isLifetime = false;
      org.isComplimentary = false;
      break;
    }
    case "EXTEND_TRIAL": {
      const days = d.days || 15;
      const base =
        org.subscriptionEndsAt && org.subscriptionEndsAt.getTime() > now
          ? org.subscriptionEndsAt.getTime()
          : now;
      org.subscriptionEndsAt = new Date(base + days * 86400000);
      if (org.subscriptionStatus === "EXPIRED") org.subscriptionStatus = "TRIAL";
      break;
    }
    case "PAUSE_TRIAL": {
      const remaining = org.subscriptionEndsAt
        ? Math.max(0, Math.ceil((org.subscriptionEndsAt.getTime() - now) / 86400000))
        : 0;
      org.subscriptionStatus = "PAUSED";
      org.trialPausedAt = new Date();
      org.trialRemainingDaysOnPause = remaining;
      break;
    }
    case "RESUME_TRIAL": {
      const remaining = org.trialRemainingDaysOnPause ?? 7;
      org.subscriptionStatus = "TRIAL";
      org.subscriptionEndsAt = new Date(now + remaining * 86400000);
      org.trialPausedAt = undefined;
      org.trialRemainingDaysOnPause = undefined;
      break;
    }
    case "EXPIRE_NOW": {
      org.subscriptionStatus = "EXPIRED";
      org.subscriptionEndsAt = new Date(now - 1000);
      org.isLifetime = false;
      org.isComplimentary = false;
      break;
    }
    case "SET_PLAN": {
      if (d.plan) org.plan = d.plan;
      org.subscriptionStatus = "ACTIVE";
      org.isLifetime = false;
      org.isComplimentary = false;
      if (d.days) org.subscriptionEndsAt = new Date(now + d.days * 86400000);
      break;
    }
    case "GRANT_LIFETIME": {
      org.subscriptionStatus = "LIFETIME";
      org.isLifetime = true;
      org.isComplimentary = false;
      org.plan = "ENTERPRISE";
      org.subscriptionEndsAt = undefined;
      break;
    }
    case "GRANT_COMPLIMENTARY": {
      org.subscriptionStatus = "COMPLIMENTARY";
      org.isComplimentary = true;
      org.isLifetime = false;
      if (d.days) org.subscriptionEndsAt = new Date(now + d.days * 86400000);
      break;
    }
    case "SET_ORG_STATUS": {
      if (d.organizationStatus) org.organizationStatus = d.organizationStatus;
      break;
    }
    case "SET_LIMITS": {
      org.customLimits = { ...(org.customLimits || {}), ...(d.customLimits || {}) };
      break;
    }
    case "SET_FEATURE_OVERRIDES": {
      org.featureOverrides = { ...(org.featureOverrides || {}), ...(d.featureOverrides || {}) };
      break;
    }
  }

  if (d.reason) org.statusReason = d.reason;
  await org.save();

  await AuditLog.create({
    organizationId: org._id,
    actorId: admin.userId,
    actorEmail: admin.email,
    action: `ADMIN_ORG_${d.action}`,
    resource: "Organization",
    resourceId: String(org._id),
    metadata: {
      reason: d.reason || "",
      previous: prev,
      next: {
        plan: org.plan,
        organizationStatus: org.organizationStatus,
        subscriptionStatus: org.subscriptionStatus,
        subscriptionEndsAt: org.subscriptionEndsAt,
        isLifetime: org.isLifetime,
        isComplimentary: org.isComplimentary,
      },
    },
  });

  return NextResponse.json({ organization: org });
}
