import { describe, it, expect } from "vitest";
import {
  calculateRemainingDays,
  isFeatureEnabledForOrg,
  isWithinUsageLimit,
  canPerformWriteOperation,
} from "../src/services/entitlements";

describe("Centralized Entitlement Engine", () => {
  it("calculates remaining trial days accurately and handles paused state", () => {
    const future = new Date(Date.now() + 10 * 86400000);
    expect(calculateRemainingDays(future, null, "TRIAL")).toBe(10);
    expect(calculateRemainingDays(null, 14, "PAUSED")).toBe(14);
    expect(calculateRemainingDays(null, null, "LIFETIME")).toBeNull();
  });

  it("enforces feature overrides and blocks suspended organizations", () => {
    expect(
      isFeatureEnabledForOrg(
        {
          organizationStatus: "ACTIVE",
          subscriptionStatus: "TRIAL",
          featureOverrides: { marketplace: false },
        },
        "marketplace"
      )
    ).toBe(false);

    expect(
      isFeatureEnabledForOrg(
        { organizationStatus: "SUSPENDED", subscriptionStatus: "ACTIVE" },
        "property_management"
      )
    ).toBe(false);
  });

  it("handles unlimited (-1) usage limits and blocks write on expired/read-only orgs", () => {
    expect(isWithinUsageLimit(999, -1)).toBe(true);
    expect(isWithinUsageLimit(3, 3)).toBe(false);
    expect(
      canPerformWriteOperation({ organizationStatus: "READ_ONLY", subscriptionStatus: "ACTIVE" }).allowed
    ).toBe(false);
    expect(
      canPerformWriteOperation({ organizationStatus: "ACTIVE", subscriptionStatus: "LIFETIME", isLifetime: true }).allowed
    ).toBe(true);
  });
});
