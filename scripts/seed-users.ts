import { connectDB } from "../src/lib/db";
import { Organization } from "../src/models/Organization";
import { User } from "../src/models/User";
import { hashPassword } from "../src/lib/auth";

/**
 * Repeatable, safe user seeding script.
 * NEVER hardcode passwords in this file. Pass them via environment variables at runtime:
 *
 *   SEED_ADMIN_EMAIL=admin@example.com SEED_ADMIN_PASSWORD=... \
 *   SEED_OWNER_EMAIL=owner@example.com SEED_OWNER_PASSWORD=... \
 *   npx tsx scripts/seed-users.ts
 */
async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const ownerEmail = process.env.SEED_OWNER_EMAIL?.toLowerCase();
  const ownerPassword = process.env.SEED_OWNER_PASSWORD;
  const tenantEmail = process.env.SEED_TENANT_EMAIL?.toLowerCase();
  const tenantPassword = process.env.SEED_TENANT_PASSWORD;

  await connectDB();

  if (adminEmail && adminPassword) {
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      const passwordHash = await hashPassword(adminPassword);
      await User.create({
        name: "RentSathi Super Admin",
        email: adminEmail,
        passwordHash,
        role: "SUPER_ADMIN",
        isActive: true,
      });
      console.log(`[seed] Created SUPER_ADMIN: ${adminEmail}`);
    } else {
      console.log(`[seed] SUPER_ADMIN already exists: ${adminEmail}`);
    }
  }

  if (ownerEmail && ownerPassword) {
    let org = await Organization.findOne({ slug: "test-owner-org" });
    if (!org) {
      org = await Organization.create({
        name: "Test Property Group",
        slug: "test-owner-org",
        plan: "FREE",
        subscriptionStatus: "TRIAL",
        billingTimezone: "Asia/Kathmandu",
      });
    }

    const existingOwner = await User.findOne({ email: ownerEmail });
    if (!existingOwner) {
      const passwordHash = await hashPassword(ownerPassword);
      await User.create({
        name: "Test Property Owner",
        email: ownerEmail,
        passwordHash,
        role: "OWNER",
        organizationId: org._id,
        isActive: true,
      });
      console.log(`[seed] Created OWNER: ${ownerEmail}`);
    } else {
      console.log(`[seed] OWNER already exists: ${ownerEmail}`);
    }
  }

  if (tenantEmail && tenantPassword) {
    let org = await Organization.findOne({ slug: "test-owner-org" });
    if (!org) {
      org = await Organization.create({
        name: "Test Property Group",
        slug: "test-owner-org",
        plan: "FREE",
        subscriptionStatus: "TRIAL",
        billingTimezone: "Asia/Kathmandu",
      });
    }

    const existingTenant = await User.findOne({ email: tenantEmail });
    if (!existingTenant) {
      const passwordHash = await hashPassword(tenantPassword);
      await User.create({
        name: "Test Tenant",
        email: tenantEmail,
        passwordHash,
        role: "TENANT",
        organizationId: org._id,
        isActive: true,
      });
      console.log(`[seed] Created TENANT: ${tenantEmail}`);
    } else {
      console.log(`[seed] TENANT already exists: ${tenantEmail}`);
    }
  }

  process.exit(0);
}

main().catch((err) => {
  console.error("[seed] Failed:", err);
  process.exit(1);
});
