import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getStorageProvider } from "@/lib/storage";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId || !["OWNER", "MANAGER"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please attach an image file." }, { status: 400 });
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      return NextResponse.json({ error: "Only JPG, PNG, and WebP images are allowed." }, { status: 400 });
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const stored = await getStorageProvider().put(
      "public/property-images",
      session.organizationId,
      file.name,
      buffer,
      file.type
    );
    return NextResponse.json(
      {
        key: stored.relativeKey,
        url: `/api/files/public/${stored.relativeKey.replace(/^public\//, "")}`,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[Marketplace Upload]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Image upload failed" },
      { status: 400 }
    );
  }
}
