import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { SupportTicket } from "@/models/SupportTicket";
import { AuditLog } from "@/models/AuditLog";

const updateSchema = z.object({
  status: z.enum(["OPEN", "ASSIGNED", "IN_PROGRESS", "WAITING_CUSTOMER", "RESOLVED", "CLOSED"]),
  adminResponse: z.string().max(2000).optional(),
});

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });

  const parsed = updateSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 });

  const { id } = await context.params;
  await connectDB();

  const ticket = await SupportTicket.findByIdAndUpdate(
    id,
    {
      $set: {
        status: parsed.data.status,
        ...(parsed.data.adminResponse ? { adminResponse: parsed.data.adminResponse } : {}),
      },
    },
    { new: true }
  );
  if (!ticket) return NextResponse.json({ error: "Ticket not found" }, { status: 404 });

  await AuditLog.create({
    actorId: admin.userId,
    actorEmail: admin.email,
    action: "SUPPORT_TICKET_UPDATED",
    resource: "SupportTicket",
    resourceId: String(ticket._id),
    metadata: { status: ticket.status },
  });

  return NextResponse.json({ ticket });
}
