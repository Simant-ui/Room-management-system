import crypto from "crypto";

export function generateSixDigitOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtp(email: string, otp: string): string {
  return crypto
    .createHash("sha256")
    .update(`${email.toLowerCase().trim()}:${otp.trim()}`)
    .digest("hex");
}

export function generateRegistrationCode(): string {
  const seg = () => crypto.randomBytes(2).toString("hex").toUpperCase();
  return `RS-${seg()}-${seg()}-${seg()}`;
}

export function generateOwnerUsername(seqNumber?: number): string {
  if (typeof seqNumber === "number" && seqNumber > 0) {
    return `RSOWN-${String(seqNumber).padStart(6, "0")}`;
  }
  return `RSOWN-${crypto.randomInt(100000, 999999)}`;
}

export function generateTempPassword(length = 16): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*";
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}
