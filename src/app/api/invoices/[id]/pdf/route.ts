import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { Invoice } from "@/models/Invoice";
import { Organization } from "@/models/Organization";
import { generateInvoicePdf } from "@/lib/pdf";
import { getStorageProvider } from "@/lib/storage";

export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || !session.organizationId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  await connectDB();

  const invoice = await Invoice.findOne({ _id: id, organizationId: session.organizationId })
    .populate("tenantId", "fullName unitNumber")
    .populate("propertyId", "name")
    .lean();

  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  const org = await Organization.findById(session.organizationId).select("name").lean();
  const tenant = invoice.tenantId as unknown as { fullName: string; unitNumber: string };
  const property = invoice.propertyId as unknown as { name: string };

  const pdfBytes = await generateInvoicePdf({
    invoiceNumber: invoice.invoiceNumber,
    organizationName: org?.name ?? "RentSathi Landlord",
    tenantName: tenant?.fullName ?? "Tenant",
    propertyName: property?.name ?? "Property",
    unitNumber: tenant?.unitNumber ?? "-",
    billingMonth: invoice.billingMonth,
    dueDate: new Date(invoice.dueDate).toISOString().slice(0, 10),
    rentAmount: invoice.rentAmount,
    electricityAmount: invoice.electricityAmount,
    electricityUnits: invoice.electricityUnits,
    waterAmount: invoice.waterAmount,
    maintenanceAmount: invoice.maintenanceAmount,
    previousBalance: invoice.previousBalance,
    totalAmount: invoice.totalAmount,
    status: invoice.status,
  });

  // Persist PDF to private VPS storage asynchronously if not saved yet
  if (!invoice.pdfStorageKey) {
    try {
      const storage = getStorageProvider();
      const stored = await storage.put(
        "private/invoices",
        session.organizationId,
        `${invoice.invoiceNumber}.pdf`,
        Buffer.from(pdfBytes),
        "application/pdf"
      );
      await Invoice.updateOne({ _id: invoice._id }, { pdfStorageKey: stored.relativeKey });
    } catch {
      // Do not fail download if storage write transiently fails
    }
  }

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${invoice.invoiceNumber}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
