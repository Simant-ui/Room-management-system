export const PLATFORM_FEATURES = [
  "property_management",
  "tenant_management",
  "automatic_billing",
  "electricity_billing",
  "fonepay_static_qr",
  "fonepay_dynamic_qr",
  "accounting",
  "maintenance",
  "assets",
  "vendors",
  "marketplace",
  "pdf_exports",
] as const;

export type PlatformFeatureKey = (typeof PLATFORM_FEATURES)[number];

export interface EntitlementSnapshot {
  organizationStatus: string;
  subscriptionStatus: string;
  subscriptionEndsAt?: Date | string | null;
  trialPausedAt?: Date | string | null;
  trialRemainingDaysOnPause?: number | null;
  isLifetime?: boolean;
  isComplimentary?: boolean;
  featureOverrides?: Record<string, boolean> | null;
  customLimits?: {
    maxProperties?: number;
    maxUnits?: number;
    maxStaff?: number;
  } | null;
}

export function calculateRemainingDays(
  endsAt?: Date | string | null,
  pausedDays?: number | null,
  status?: string
): number | null {
  if (status === "LIFETIME") return null;
  if (status === "PAUSED" && typeof pausedDays === "number") return Math.max(0, Math.ceil(pausedDays));
  if (!endsAt) return null;
  const diffMs = new Date(endsAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diffMs / 86400000));
}

export function isFeatureEnabledForOrg(
  org: EntitlementSnapshot,
  feature: PlatformFeatureKey
): boolean {
  if (org.organizationStatus === "SUSPENDED") return false;
  if (org.featureOverrides && typeof org.featureOverrides[feature] === "boolean") {
    return org.featureOverrides[feature];
  }
  return true;
}

export function isWithinUsageLimit(currentCount: number, limit?: number | null): boolean {
  if (limit === undefined || limit === null || limit === -1) return true;
  return currentCount < limit;
}

export function canPerformWriteOperation(org: EntitlementSnapshot): { allowed: boolean; reason?: string } {
  if (org.organizationStatus === "SUSPENDED") {
    return { allowed: false, reason: "Organization is suspended by platform administrator." };
  }
  if (org.organizationStatus === "READ_ONLY") {
    return { allowed: false, reason: "Organization is currently in read-only mode." };
  }
  if (org.isLifetime || org.isComplimentary || org.subscriptionStatus === "LIFETIME" || org.subscriptionStatus === "COMPLIMENTARY") {
    return { allowed: true };
  }
  if (org.subscriptionStatus === "EXPIRED" || org.subscriptionStatus === "CANCELLED") {
    return { allowed: false, reason: "Subscription or trial has expired. Please renew to make changes." };
  }
  if (org.subscriptionEndsAt && new Date(org.subscriptionEndsAt).getTime() < Date.now() && org.subscriptionStatus !== "PAUSED") {
    return { allowed: false, reason: "Trial or subscription period has ended." };
  }
  return { allowed: true };
}
