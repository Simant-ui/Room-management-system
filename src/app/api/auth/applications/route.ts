import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { OtpChallenge } from "@/models/OtpChallenge";
import { OwnerApplication } from "@/models/OwnerApplication";
import { RegistrationCode } from "@/models/RegistrationCode";
import { sendMail, buildBrandedEmailHtml } from "@/lib/email";

const appSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().min(7).max(20),
  province: z.string().max(80).optional(),
  district: z.string().max(80).optional(),
  municipality: z.string().max(80).optional(),
  address: z.string().min(3).max(250),
  businessName: z.string().min(2).max(120),
  businessType: z.enum(["INDIVIDUAL", "COMPANY"]).default("INDIVIDUAL"),
  panNumber: z.string().max(40).optional(),
  propertyName: z.string().max(120).optional(),
  propertyType: z.string().default("APARTMENT"),
  estimatedUnits: z.coerce.number().int().min(1).default(1),
  registrationCode: z.string().max(40).optional(),
});

export async function POST(req: Request) {
  const parsed = appSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check all required fields.", details: parsed.error.flatten() }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase().trim();
  await connectDB();

  // Require real verified OTP challenge
  const verifiedOtp = await OtpChallenge.findOne({
    email,
    purpose: "OWNER_REGISTRATION",
    verifiedAt: { $exists: true },
    usedAt: { $exists: false },
  }).sort({ verifiedAt: -1 });

  if (!verifiedOtp) {
    return NextResponse.json(
      { error: "Please verify your email with the 6-digit OTP before submitting." },
      { status: 400 }
    );
  }

  // Prevent duplicate pending application
  const pending = await OwnerApplication.exists({ email, status: "PENDING_APPROVAL" });
  if (pending) {
    return NextResponse.json(
      { error: "A pending registration application already exists for this email." },
      { status: 409 }
    );
  }

  // Validate registration code if supplied
  let cleanCode: string | undefined;
  if (parsed.data.registrationCode?.trim()) {
    cleanCode = parsed.data.registrationCode.trim().toUpperCase();
    const codeDoc = await RegistrationCode.findOne({ code: cleanCode, isActive: true });
    if (!codeDoc) {
      return NextResponse.json({ error: "Invalid or revoked registration code." }, { status: 400 });
    }
    if (codeDoc.expiresAt && codeDoc.expiresAt.getTime() < Date.now()) {
      return NextResponse.json({ error: "Registration code has expired." }, { status: 400 });
    }
    if (codeDoc.usedCount >= codeDoc.maxUses) {
      return NextResponse.json({ error: "Registration code usage limit has been reached." }, { status: 400 });
    }
  }

  // Consume OTP single-use
  verifiedOtp.usedAt = new Date();
  await verifiedOtp.save();

  const applicationNumber = `APP-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
  const application = await OwnerApplication.create({
    applicationNumber,
    fullName: parsed.data.fullName,
    email,
    phone: parsed.data.phone,
    province: parsed.data.province,
    district: parsed.data.district,
    municipality: parsed.data.municipality,
    address: parsed.data.address,
    businessName: parsed.data.businessName,
    businessType: parsed.data.businessType,
    panNumber: parsed.data.panNumber,
    propertyName: parsed.data.propertyName,
    propertyType: parsed.data.propertyType,
    estimatedUnits: parsed.data.estimatedUnits,
    emailVerified: true,
    registrationCode: cleanCode,
    status: "PENDING_APPROVAL",
  });

  await sendMail({
    to: email,
    subject: `RentSathi — Application Received (#${applicationNumber})`,
    html: buildBrandedEmailHtml(
      "Application Submitted Successfully",
      `<p style="font-size:14px;">Dear ${parsed.data.fullName},</p>
       <p style="font-size:14px;">Your registration application (<strong>${applicationNumber}</strong>) has been submitted successfully. Our administration team will review your information. You will receive an email once your application is approved.</p>`
    ),
  });

  return NextResponse.json(
    {
      ok: true,
      applicationNumber: application.applicationNumber,
      message:
        "Your registration application has been submitted successfully. Our administration team will review your information. You will receive an email once your application is approved.",
    },
    { status: 201 }
  );
}
