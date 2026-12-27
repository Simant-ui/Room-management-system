import { NextResponse } from "next/server";
import { getSession, getAdminSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { FileAsset } from "@/models/FileAsset";
import { getStorageProvider } from "@/lib/storage";

export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  const admin = await getAdminSession();
  const session = admin ?? (await getSession());
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  await connectDB();

  const filter = admin
    ? { _id: id }
    : { _id: id, organizationId: session.organizationId };

  const asset = await FileAsset.findOne(filter).lean();
  if (!asset) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  try {
    const storage = getStorageProvider();
    const buffer = await storage.getBuffer(asset.storageKey);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": asset.mimeType,
        "Content-Disposition": `inline; filename="${asset.filename}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "File unavailable on storage" }, { status: 404 });
  }
}
