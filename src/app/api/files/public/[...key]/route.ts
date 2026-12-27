import { NextResponse } from "next/server";
import path from "path";
import { getStorageProvider } from "@/lib/storage";

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

export async function GET(_req: Request, context: { params: Promise<{ key: string[] }> }) {
  const { key } = await context.params;
  if (!key || key.length === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const relativeKey = path.posix.join("public", ...key);
  const ext = path.extname(relativeKey).toLowerCase();
  const contentType = MIME_BY_EXT[ext];
  if (!contentType) {
    return NextResponse.json({ error: "Unsupported public media type" }, { status: 400 });
  }

  try {
    const storage = getStorageProvider();
    const buffer = await storage.getBuffer(relativeKey);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }
}
