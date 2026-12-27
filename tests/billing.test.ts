import { describe, it, expect } from "vitest";
import { calculateElectricityCharge, getCurrentBillingPeriod } from "../src/lib/billing";
import { generatePrn, signFonepayPayload } from "../src/lib/fonepay";

describe("Billing utilities", () => {
  it("calculates electricity units and NPR amount accurately", () => {
    const result = calculateElectricityCharge(120, 155, 12);
    expect(result.units).toBe(35);
    expect(result.amount).toBe(420);
  });

  it("rejects decreasing meter readings", () => {
    expect(() => calculateElectricityCharge(200, 150, 12)).toThrow();
  });

  it("formats current billing period in Asia/Kathmandu", () => {
    const period = getCurrentBillingPeriod("Asia/Kathmandu");
    expect(period.label).toMatch(/^\d{4}-\d{2}$/);
  });
});

describe("Fonepay HMAC-SHA512 utilities", () => {
  it("generates unique single-use PRNs", () => {
    const a = generatePrn();
    const b = generatePrn();
    expect(a).not.toBe(b);
    expect(a.startsWith("PRN-")).toBe(true);
  });

  it("signs payloads with deterministic 128-char hex HMAC-SHA512", () => {
    const sig = signFonepayPayload("test_secret", "100.00,PRN-1,MERCH,r1,r2");
    expect(sig).toMatch(/^[a-f0-9]{128}$/);
  });
});
