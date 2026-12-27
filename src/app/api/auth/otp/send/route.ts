import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { OtpChallenge } from "@/models/OtpChallenge";
import { generateSixDigitOtp, hashOtp } from "@/lib/credentials";
import { sendMail, buildBrandedEmailHtml } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const sendSchema = z.object({
  email: z.string().email(),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = await checkRateLimit(`otp-send:${ip}`, 10, 300);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many OTP requests. Please try again later." }, { status: 429 });
  }

  const parsed = sendSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase().trim();
  await connectDB();

  // Enforce 60-second resend cooldown
  const recent = await OtpChallenge.findOne({
    email,
    purpose: "OWNER_REGISTRATION",
    createdAt: { $gt: new Date(Date.now() - 60 * 1000) },
  }).lean();

  if (recent) {
    return NextResponse.json(
      { error: "Please wait 60 seconds before requesting another verification code." },
      { status: 429 }
    );
  }

  // Invalidate any previous unused OTPs
  await OtpChallenge.updateMany(
    { email, purpose: "OWNER_REGISTRATION", usedAt: { $exists: false } },
    { $set: { usedAt: new Date() } }
  );

  const otp = generateSixDigitOtp();
  const otpHash = hashOtp(email, otp);

  await OtpChallenge.create({
    email,
    purpose: "OWNER_REGISTRATION",
    otpHash,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000), // 5 minutes
  });

  const emailResult = await sendMail({
    to: email,
    subject: "RentSathi — Email Verification OTP",
    html: buildBrandedEmailHtml(
      "Verify Your Email Address",
      `<p style="margin:0 0 12px;font-size:14px;">Use the 6-digit verification code below to verify your email for RentSathi property owner registration:</p>
       <div style="background:#F8FAFC;border:1px dashed #0F766E;border-radius:8px;padding:16px;text-align:center;font-size:28px;font-weight:700;letter-spacing:0.25em;color:#0F766E;margin:16px 0;">${otp}</div>
       <p style="margin:0;font-size:12px;color:#64748B;">This code expires in <strong>5 minutes</strong>. Never share it with anyone.</p>`
    ),
  });

  if (!emailResult.sent) {
    return NextResponse.json(
      { error: emailResult.error || "Unable to send verification email. Check SMTP settings." },
      { status: 503 }
    );
  }

  // NEVER return the OTP in the API response!
  return NextResponse.json({ ok: true, message: "Verification code sent to your email." });
}
