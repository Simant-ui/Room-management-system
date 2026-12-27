import { Queue, Worker, type Job } from "bullmq";
import IORedis from "ioredis";
import { getEnv } from "../src/lib/env";
import { runMonthlyBillingJob } from "./billing/monthlyBilling";
import { runOverdueAndReminderScan } from "./notifications/reminders";
import { runTempCleanup } from "./accounting/cleanup";

const env = getEnv();
const TZ = env.TZ || "Asia/Kathmandu";

const connection = new IORedis(env.REDIS_URL, {
  maxRetriesPerRequest: null,
  enableReadyCheck: true,
});

const billingQueue = new Queue("rentsathi-billing", { connection });
const maintenanceQueue = new Queue("rentsathi-maintenance", { connection });

async function registerSchedules() {
  // Run monthly rent generation on the 1st of every month at 06:00 Asia/Kathmandu
  await billingQueue.upsertJobScheduler(
    "monthly-rent-generation",
    { pattern: "0 6 1 * *", tz: TZ },
    { name: "generate-monthly-invoices", opts: { attempts: 3, backoff: { type: "exponential", delay: 30000 } } }
  );

  // Scan overdue invoices, lease expiries, and subscription expiries daily at 08:00 Asia/Kathmandu
  await maintenanceQueue.upsertJobScheduler(
    "daily-reminders",
    { pattern: "0 8 * * *", tz: TZ },
    { name: "overdue-and-reminders", opts: { attempts: 3, backoff: { type: "exponential", delay: 15000 } } }
  );

  // Clean temp storage files daily at 02:30 Asia/Kathmandu
  await maintenanceQueue.upsertJobScheduler(
    "daily-temp-cleanup",
    { pattern: "30 2 * * *", tz: TZ },
    { name: "temp-cleanup", opts: { attempts: 2, backoff: { type: "fixed", delay: 10000 } } }
  );
}

const billingWorker = new Worker(
  "rentsathi-billing",
  async (job: Job) => {
    console.log(`[Worker] Processing billing job ${job.name} (${job.id})`);
    if (job.name === "generate-monthly-invoices") {
      return runMonthlyBillingJob(job.data?.billingMonth);
    }
    throw new Error(`Unknown billing job: ${job.name}`);
  },
  { connection, concurrency: 2 }
);

const maintenanceWorker = new Worker(
  "rentsathi-maintenance",
  async (job: Job) => {
    console.log(`[Worker] Processing maintenance job ${job.name} (${job.id})`);
    if (job.name === "overdue-and-reminders") return runOverdueAndReminderScan();
    if (job.name === "temp-cleanup") return runTempCleanup(24);
    throw new Error(`Unknown maintenance job: ${job.name}`);
  },
  { connection, concurrency: 2 }
);

for (const w of [billingWorker, maintenanceWorker]) {
  w.on("failed", (job, err) => {
    console.error(`[Worker] Job ${job?.id} (${job?.name}) failed:`, err.message);
  });
  w.on("completed", (job) => {
    console.log(`[Worker] Job ${job.id} (${job.name}) completed.`);
  });
}

async function shutdown(signal: string) {
  console.log(`[Worker] Received ${signal}, shutting down gracefully...`);
  await Promise.all([billingWorker.close(), maintenanceWorker.close()]);
  await Promise.all([billingQueue.close(), maintenanceQueue.close()]);
  await connection.quit();
  process.exit(0);
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));

registerSchedules()
  .then(() => {
    console.log(`[Worker] RentSathi BullMQ worker running (TZ=${TZ}).`);
  })
  .catch((err) => {
    console.error("[Worker] Fatal startup error:", err);
    process.exit(1);
  });
