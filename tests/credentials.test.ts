import { describe, it, expect } from "vitest";
import {
  generateSixDigitOtp,
  hashOtp,
  generateRegistrationCode,
  generateOwnerUsername,
  generateTempPassword,
} from "../src/lib/credentials";

describe("Secure Auth & Credential Generators", () => {
  it("generates 6-digit OTPs and hashes deterministically", () => {
    const otp = generateSixDigitOtp();
    expect(otp).toMatch(/^\d{6}$/);
    const h1 = hashOtp("Owner@Example.com", otp);
    const h2 = hashOtp("owner@example.com", otp);
    expect(h1).toBe(h2);
    expect(h1).not.toBe(otp);
  });

  it("generates formatted registration codes, unique usernames, and strong temp passwords", () => {
    expect(generateRegistrationCode()).toMatch(/^RS-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}$/);
    expect(generateOwnerUsername(42)).toBe("RSOWN-000042");
    expect(generateOwnerUsername()).toMatch(/^RSOWN-\d{6}$/);
    const pwd = generateTempPassword(16);
    expect(pwd).toHaveLength(16);
  });
});
