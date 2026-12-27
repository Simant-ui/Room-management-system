import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, getAdminSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { SupportTicket } from "@/models/SupportTicket";

const ticketSchema = z.object({
  category: z.enum([
    "ACCOUNT",
    "LOGIN",
    "BILLING",
    "PAYMENT",
    "FONEPAY",
    "UTILITY",
    "PROPERTY",
    "TENANT",
    "SUBSCRIPTION",
    "TECHNICAL",
    "GENERAL",
  ]).default("GENERAL"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
  subject: z.string().min(3).max(200),
  description: z.string().min(5).max(3000),
});

export async function GET() {
  const admin = await getAdminSession();
  const session = admin ?? (await getSession());
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();
  const filter = admin ? {} : { createdBy: session.userId };
  const items = await SupportTicket.find(filter).sort({ createdAt: -1 }).limit(100).lean();
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const admin = await getAdminSession();
  const session = admin ?? (await getSession());
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = ticketSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid ticket data", details: parsed.error.flatten() }, { status: 400 });
  }

  await connectDB();
  const ticketNumber = `TKT-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
  const ticket = await SupportTicket.create({
    ticketNumber,
    organizationId: session.organizationId,
    createdBy: session.userId,
    creatorEmail: session.email,
    ...parsed.data,
    status: "OPEN",
  });

  return NextResponse.json({ ticket }, { status: 201 });
}
