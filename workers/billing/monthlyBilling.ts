import crypto from "crypto";
import mongoose from "mongoose";
import { connectDB } from "../../src/lib/db";
import { acquireLock, releaseLock } from "../../src/lib/redis";
import { getCurrentBillingPeriod } from "../../src/lib/billing";
import { Tenant } from "../../src/models/Tenant";
import { Invoice } from "../../src/models/Invoice";
import { recordInvoiceJournal } from "../../src/services/accounting";

export async function runMonthlyBillingJob(billingMonthOverride?: string) {
  const billingMonth = billingMonthOverride || getCurrentBillingPeriod("Asia/Kathmandu").label;
  const lockKey = `monthly-billing:${billingMonth}`;
  const token = await acquireLock(lockKey, 10 * 60 * 1000);
  if (!token) {
    console.log(`[BillingWorker] Skipping ${billingMonth}; lock held by another worker.`);
    return { skipped: true, created: 0 };
  }

  let created = 0;
  let skipped = 0;
  try {
    await connectDB();
    const cursor = Tenant.find({ status: "ACTIVE" }).cursor();

    for await (const tenant of cursor) {
      const idempotencyKey = `${tenant.organizationId}:${tenant._id}:${billingMonth}`;
      const exists = await Invoice.exists({ idempotencyKey });
      if (exists) {
        skipped++;
        continue;
      }

      const session = await mongoose.startSession();
      try {
        await session.withTransaction(async () => {
          const invoiceNumber = `INV-${billingMonth.replace("-", "")}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
          const [inv] = await Invoice.create(
            [
              {
                organizationId: tenant.organizationId,
                propertyId: tenant.propertyId,
                tenantId: tenant._id,
                invoiceNumber,
                billingMonth,
                dueDate: new Date(Date.now() + 7 * 86400000),
                rentAmount: tenant.monthlyRent,
                electricityUnits: 0,
                electricityAmount: 0,
                waterAmount: 0,
                maintenanceAmount: 0,
                previousBalance: 0,
                totalAmount: tenant.monthlyRent,
                idempotencyKey,
              },
            ],
            { session }
          );

          await recordInvoiceJournal({
            organizationId: tenant.organizationId,
            invoiceId: String(inv._id),
            invoiceNumber,
            totalAmount: tenant.monthlyRent,
            session,
          });
        });
        created++;
      } catch (err) {
        console.error(`[BillingWorker] Failed for tenant ${tenant._id}:`, err);
      } finally {
        await session.endSession();
      }
    }

    console.log(`[BillingWorker] Completed ${billingMonth}: created=${created}, skipped=${skipped}`);
    return { skipped: false, created, alreadyExisted: skipped };
  } finally {
    await releaseLock(lockKey, token);
  }
}
