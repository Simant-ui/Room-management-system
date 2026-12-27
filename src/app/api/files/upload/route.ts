import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { FileAsset } from "@/models/FileAsset";
import { Organization } from "@/models/Organization";
import { getStorageProvider, ALLOWED_MIME_TYPES, type StorageBucketCategory } from "@/lib/storage";

const ALLOWED_CATEGORIES = new Set<StorageBucketCategory>([
  "public/property-images",
  "public/unit-images",
  "public/profile-photos",
  "private/tenant-documents",
  "private/citizenship-documents",
  "private/rental-agreements",
  "private/payment-proofs",
  "private/maintenance-attachments",
]);

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !session.organizationId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const categoryRaw = String(formData.get("category") || "private/tenant-documents") as StorageBucketCategory;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    if (!ALLOWED_CATEGORIES.has(categoryRaw)) {
      return NextResponse.json({ error: "Invalid storage category" }, { status: 400 });
    }
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json({ error: `File type not allowed: ${file.type}` }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const storage = getStorageProvider();
    const stored = await storage.put(categoryRaw, session.organizationId, file.name, buffer, file.type);

    await connectDB();
    const visibility = categoryRaw.startsWith("public/") ? "PUBLIC" : "PRIVATE";
    const asset = await FileAsset.create({
      organizationId: session.organizationId,
      uploadedBy: session.userId,
      category: categoryRaw,
      visibility,
      originalName: file.name,
      filename: stored.filename,
      storageKey: stored.relativeKey,
      mimeType: stored.mimeType,
      sizeBytes: stored.sizeBytes,
      checksumSha256: stored.checksumSha256,
    });

    await Organization.updateOne(
      { _id: session.organizationId },
      { $inc: { storageUsedBytes: stored.sizeBytes } }
    );

    const accessUrl =
      visibility === "PUBLIC"
        ? `/api/files/public/${stored.relativeKey.replace(/^public\//, "")}`
        : `/api/files/private/${asset._id}`;

    return NextResponse.json({ asset, url: accessUrl }, { status: 201 });
  } catch (err) {
    console.error("[File Upload]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}
