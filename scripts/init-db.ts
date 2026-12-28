import { connectDB } from "../src/lib/db";
import { Organization } from "../src/models/Organization";
import { User } from "../src/models/User";
import { Property } from "../src/models/Property";
import { Tenant } from "../src/models/Tenant";
import { Invoice } from "../src/models/Invoice";
import { Payment } from "../src/models/Payment";
import { LedgerEntry } from "../src/models/LedgerEntry";
import { FileAsset } from "../src/models/FileAsset";
import { MaintenanceRequest } from "../src/models/MaintenanceRequest";
import { AuditLog } from "../src/models/AuditLog";
import { FonepayTransaction } from "../src/models/FonepayTransaction";
import { PaymentGatewayConfig } from "../src/models/PaymentGatewayConfig";
import { PropertyPaymentConfig } from "../src/models/PropertyPaymentConfig";
import { PaymentVerification } from "../src/models/PaymentVerification";
import { Expense } from "../src/models/Expense";
import { RentalUnit } from "../src/models/RentalUnit";
import { PropertyAssignment } from "../src/models/PropertyAssignment";
import { RentalAgreement } from "../src/models/RentalAgreement";
import { SupportTicket } from "../src/models/SupportTicket";
import { SubscriptionPlan } from "../src/models/SubscriptionPlan";
import { PropertyAsset } from "../src/models/PropertyAsset";
import { Vendor } from "../src/models/Vendor";
import { OtpChallenge } from "../src/models/OtpChallenge";
import { RegistrationCode } from "../src/models/RegistrationCode";
import { OwnerApplication } from "../src/models/OwnerApplication";
import { ListingInquiry } from "../src/models/ListingInquiry";
import { MarketplaceListing } from "../src/models/MarketplaceListing";
import { MarketplaceSettings } from "../src/models/MarketplaceSettings";
import { ListingVisitRequest } from "../src/models/ListingVisitRequest";
import { RentalApplication } from "../src/models/RentalApplication";
import { ListingReport } from "../src/models/ListingReport";
import { TenantBusiness } from "../src/models/TenantBusiness";

async function main() {
  console.log("[init-db] Connecting to MongoDB and ensuring indexes...");
  await connectDB();

  await Promise.all([
    Organization.syncIndexes(),
    User.syncIndexes(),
    Property.syncIndexes(),
    Tenant.syncIndexes(),
    Invoice.syncIndexes(),
    Payment.syncIndexes(),
    LedgerEntry.syncIndexes(),
    FileAsset.syncIndexes(),
    MaintenanceRequest.syncIndexes(),
    AuditLog.syncIndexes(),
    FonepayTransaction.syncIndexes(),
    PaymentGatewayConfig.syncIndexes(),
    PropertyPaymentConfig.syncIndexes(),
    PaymentVerification.syncIndexes(),
    Expense.syncIndexes(),
    RentalUnit.syncIndexes(),
    PropertyAssignment.syncIndexes(),
    RentalAgreement.syncIndexes(),
    SupportTicket.syncIndexes(),
    SubscriptionPlan.syncIndexes(),
    PropertyAsset.syncIndexes(),
    Vendor.syncIndexes(),
    OtpChallenge.syncIndexes(),
    RegistrationCode.syncIndexes(),
    OwnerApplication.syncIndexes(),
    ListingInquiry.syncIndexes(),
    MarketplaceListing.syncIndexes(),
    MarketplaceSettings.syncIndexes(),
    ListingVisitRequest.syncIndexes(),
    RentalApplication.syncIndexes(),
    ListingReport.syncIndexes(),
    TenantBusiness.syncIndexes(),
  ]);

  console.log("[init-db] All collection indexes synchronized safely (no existing data deleted).");
  process.exit(0);
}

main().catch((err) => {
  console.error("[init-db] Error:", err);
  process.exit(1);
});
