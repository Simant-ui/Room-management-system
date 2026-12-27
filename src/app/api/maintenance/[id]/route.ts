import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { MaintenanceRequest } from "@/models/MaintenanceRequest";

const patchSchema = z.object({
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  estimatedCost: z.coerce.number().min(0).optional(),
});

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || !session.organizationId || session.role === "TENANT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = patchSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  const { id } = await context.params;
  await connectDB();

  const updated = await MaintenanceRequest.findOneAndUpdate(
    { _id: id, organizationId: session.organizationId },
    { $set: parsed.data },
    { new: true }
  );
  if (!updated) {
    return NextResponse.json({ error: "Maintenance request not found" }, { status: 404 });
  }

  return NextResponse.json({ item: updated });
}
