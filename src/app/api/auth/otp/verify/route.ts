import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { OtpChallenge } from "@/models/OtpChallenge";
import { hashOtp } from "@/lib/credentials";

const verifySchema = z.object({
  email: z.string().email(),
  otp: z.string().regex(/^\d{6}$/),
});

export async function POST(req: Request) {
  const parsed = verifySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a valid 6-digit code." }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase().trim();
  await connectDB();

  const challenge = await OtpChallenge.findOne({
    email,
    purpose: "OWNER_REGISTRATION",
    usedAt: { $exists: false },
  }).sort({ createdAt: -1 });

  if (!challenge) {
    return NextResponse.json({ error: "Invalid verification code. Please try again." }, { status: 400 });
  }

  if (challenge.expiresAt.getTime() < Date.now()) {
    return NextResponse.json(
      { error: "Your verification code has expired. Please request a new code." },
      { status: 400 }
    );
  }

  if (challenge.attempts >= challenge.maxAttempts) {
    return NextResponse.json(
      { error: "Too many invalid attempts. Please request a new code." },
      { status: 429 }
    );
  }

  const expectedHash = hashOtp(email, parsed.data.otp);
  if (expectedHash !== challenge.otpHash) {
    challenge.attempts += 1;
    await challenge.save();
    return NextResponse.json({ error: "Invalid verification code. Please try again." }, { status: 400 });
  }

  challenge.verifiedAt = new Date();
  await challenge.save();

  return NextResponse.json({ ok: true, verified: true, message: "Email verified successfully." });
}
