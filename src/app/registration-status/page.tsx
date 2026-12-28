"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Building2 } from "lucide-react";

interface SubmittedApp {
  applicationNumber: string;
  fullName: string;
  email: string;
  submittedAt: string;
}

export default function RegistrationStatusPage() {
  const [app, setApp] = useState<SubmittedApp | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("rentsathi_submitted_application");
      if (raw) setApp(JSON.parse(raw));
    } catch {}
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8FAFC]">
      <div className="w-full max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-sm text-center space-y-5">
        <div className="inline-flex items-center gap-2 font-bold text-lg text-[#101828]">
          <span className="w-8 h-8 rounded-lg bg-[#0F766E] flex items-center justify-center">
            <Building2 className="w-4 h-4 text-white" />
          </span>
          RentSathi
        </div>

        <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
        <h1 className="text-2xl font-extrabold text-[#101828]">Application Submitted Successfully</h1>

        {app && (
          <div className="rounded-xl bg-[#F0F9F7] border border-[#CCFBF1] p-4 text-left text-sm space-y-1.5">
            <p><span className="text-[#64748B]">Applicant:</span> <strong>{app.fullName}</strong></p>
            <p><span className="text-[#64748B]">Application Ref:</span> <strong className="font-mono text-[#0F766E]">{app.applicationNumber}</strong></p>
            <p><span className="text-[#64748B]">Registered Email:</span> <strong>{app.email}</strong></p>
            <p><span className="text-[#64748B]">Email Status:</span> <strong className="text-emerald-700">Verified</strong></p>
            <p><span className="text-[#64748B]">Application Status:</span> <strong className="text-amber-700">Pending Approval</strong></p>
            <p><span className="text-[#64748B]">Submitted At:</span> <strong>{new Date(app.submittedAt).toLocaleString()}</strong></p>
          </div>
        )}

        <p className="text-sm text-[#475569] leading-relaxed">
          Your email has been successfully verified and your registration application has been submitted. Our administration team will review your application. You will receive your login credentials by email once your account is approved.
        </p>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/help" className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm font-semibold text-[#334155]">
            Contact Support
          </Link>
          <Link href="/" className="px-5 py-2.5 rounded-xl bg-[#0F766E] text-white text-sm font-semibold">
            Back to Homepage
          </Link>
        </div>
      </div>
    </div>
  );
}
