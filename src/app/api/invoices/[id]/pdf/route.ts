import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { Invoice } from "@/models/Invoice";
import { Tenant } from "@/models/Tenant";
import { Organization } from "@/models/Organization";
import { generateInvoicePdf } from "@/lib/pdf";
import { getStorageProvider } from "@/lib/storage";

export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  await connectDB();

  let invoice = null;

  if (session.role === "TENANT") {
    // Strict tenant-level authorization across multiple organizations
    const rentals = await Tenant.find({
      $or: [{ userId: session.userId }, { email: session.email.toLowerCase() }],
    })
      .select("_id")
      .lean();
    const tenantIds = rentals.map((r) => r._id);
    if (tenantIds.length === 0) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    invoice = await Invoice.findOne({
      _id: id,
      tenantId: { $in: tenantIds },
      status: { $nin: ["DRAFT"] },
    })
      .populate("tenantId", "fullName unitNumber")
      .populate("propertyId", "name")
      .lean();
  } else if (session.organizationId) {
    invoice = await Invoice.findOne({ _id: id, organizationId: session.organizationId })
      .populate("tenantId", "fullName unitNumber")
      .populate("propertyId", "name")
      .lean();
  } else {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  const orgId = String(invoice.organizationId);
  const org = await Organization.findById(orgId).select("name").lean();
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

  // Persist PDF to private storage asynchronously if not saved yet
  if (!invoice.pdfStorageKey) {
    try {
      const storage = getStorageProvider();
      const stored = await storage.put(
        "private/invoices",
        orgId,
        `${invoice.invoiceNumber}.pdf`,
        Buffer.from(pdfBytes),
        "application/pdf"
      );
      await Invoice.updateOne({ _id: invoice._id }, { pdfStorageKey: stored.relativeKey });
    } catch {
      // Do not fail download if storage write transiently fails
    }
  }

  const { searchParams } = new URL(req.url);
  const disposition = searchParams.get("inline") === "1" ? "inline" : "attachment";

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${disposition}; filename="${invoice.invoiceNumber}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
