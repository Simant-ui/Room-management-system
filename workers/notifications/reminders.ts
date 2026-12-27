import { connectDB } from "../../src/lib/db";
import { Invoice } from "../../src/models/Invoice";
import { Organization } from "../../src/models/Organization";
import { Tenant } from "../../src/models/Tenant";

export async function runOverdueAndReminderScan() {
  await connectDB();
  const now = new Date();

  const overdueResult = await Invoice.updateMany(
    { status: { $in: ["UNPAID", "PARTIAL"] }, dueDate: { $lt: now } },
    { $set: { status: "OVERDUE" } }
  );

  const soon = new Date(now.getTime() + 30 * 86400000);
  const expiringLeases = await Tenant.countDocuments({
    status: "ACTIVE",
    leaseEnd: { $gte: now, $lte: soon },
  });

  const expiringSubs = await Organization.countDocuments({
    subscriptionStatus: { $in: ["ACTIVE", "TRIAL"] },
    subscriptionEndsAt: { $gte: now, $lte: soon },
  });

  console.log(
    `[ReminderWorker] Marked overdue=${overdueResult.modifiedCount}, expiringLeases=${expiringLeases}, expiringSubs=${expiringSubs}`
  );
  return { overdueUpdated: overdueResult.modifiedCount, expiringLeases, expiringSubs };
}
