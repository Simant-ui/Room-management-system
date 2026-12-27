import { describe, it, expect } from "vitest";
import { encryptSecret, decryptSecret, maskSecret } from "../src/lib/crypto";

describe("Merchant credential encryption (AES-256-GCM)", () => {
  it("encrypts and decrypts credentials losslessly", () => {
    const payload = JSON.stringify({
      username: "owner_a",
      password: "super_secret_password",
      merchantCode: "MC123456",
      apiKey: "hmac_key_abcdef",
    });

    const cipher = encryptSecret(payload);
    expect(cipher).not.toContain("super_secret_password");
    expect(cipher.split(":")).toHaveLength(3);

    const plain = decryptSecret(cipher);
    expect(plain).toBe(payload);
  });

  it("masks secrets safely without leaking full values", () => {
    expect(maskSecret("MC123456789")).toBe("*******6789");
    expect(maskSecret("abc")).toBe("****");
    expect(maskSecret("")).toBe("");
  });
});
