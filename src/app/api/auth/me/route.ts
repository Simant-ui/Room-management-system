import { NextResponse } from "next/server";
import { getSession, getAdminSession } from "@/lib/auth";

export async function GET() {
  const admin = await getAdminSession();
  const session = admin ?? (await getSession());
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  return NextResponse.json({ user: session });
}
