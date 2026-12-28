import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { Payment } from "@/models/Payment";
import { Tenant } from "@/models/Tenant";
import { Organization } from "@/models/Organization";

export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  await connectDB();

  let payment = null;
  if (session.role === "TENANT") {
    const rentals = await Tenant.find({
      $or: [{ userId: session.userId }, { email: session.email.toLowerCase() }],
    })
      .select("_id")
      .lean();
    const tenantIds = rentals.map((r) => r._id);
    if (tenantIds.length === 0) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    payment = await Payment.findOne({ _id: id, tenantId: { $in: tenantIds } })
      .populate("tenantId", "fullName unitNumber")
      .populate("invoiceId", "invoiceNumber billingMonth totalAmount paidAmount")
      .lean();
  } else if (session.organizationId) {
    payment = await Payment.findOne({ _id: id, organizationId: session.organizationId })
      .populate("tenantId", "fullName unitNumber")
      .populate("invoiceId", "invoiceNumber billingMonth totalAmount paidAmount")
      .lean();
  } else {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!payment) {
    return NextResponse.json({ error: "Payment receipt not found" }, { status: 404 });
  }

  const org = await Organization.findById(String(payment.organizationId)).select("name").lean();
  const tenant = payment.tenantId as unknown as { fullName?: string; unitNumber?: string };
  const invoice = payment.invoiceId as unknown as {
    invoiceNumber?: string;
    billingMonth?: string;
    totalAmount?: number;
    paidAmount?: number;
  };

  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const teal = rgb(0.059, 0.463, 0.431);
  const dark = rgb(0.063, 0.094, 0.157);
  const muted = rgb(0.392, 0.455, 0.545);

  // Header bar
  page.drawRectangle({ x: 0, y: 742, width: 595.28, height: 100, color: teal });
  page.drawText("PAYMENT RECEIPT", { x: 48, y: 794, size: 22, font: bold, color: rgb(1, 1, 1) });
  page.drawText(org?.name || "RentSathi Property Owner", { x: 48, y: 770, size: 12, font, color: rgb(0.8, 0.98, 0.95) });
  page.drawText(payment.receiptNumber, { x: 410, y: 790, size: 12, font: bold, color: rgb(1, 1, 1) });

  let y = 700;
  const rows: Array<[string, string]> = [
    ["Receipt Number", payment.receiptNumber],
    ["Tenant Name", tenant?.fullName || "Tenant"],
    ["Unit / Room", tenant?.unitNumber || "-"],
    ["Invoice Reference", `${invoice?.invoiceNumber || "-"} (${invoice?.billingMonth || "-"})`],
    ["Payment Method", String(payment.method || "-")],
    ["Transaction Reference", payment.reference || "-"],
    ["Payment Date", new Date(payment.paidAt).toISOString().slice(0, 10)],
    ["Amount Paid", `NPR ${Number(payment.amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`],
    [
      "Remaining Balance",
      `NPR ${Math.max(0, Number(invoice?.totalAmount || 0) - Number(invoice?.paidAmount || 0)).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
    ],
  ];

  for (const [k, v] of rows) {
    page.drawText(k, { x: 48, y, size: 11, font, color: muted });
    page.drawText(v, { x: 240, y, size: 11, font: bold, color: dark });
    y -= 28;
    page.drawLine({ start: { x: 48, y: y + 14 }, end: { x: 547, y: y + 14 }, thickness: 0.5, color: rgb(0.88, 0.91, 0.94) });
  }

  page.drawText("This is an official verified payment receipt generated via RentSathi.", {
    x: 48,
    y: 80,
    size: 9,
    font,
    color: muted,
  });

  const pdfBytes = await doc.save();
  const inline = new URL(req.url).searchParams.get("inline") === "1";

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${payment.receiptNumber}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
