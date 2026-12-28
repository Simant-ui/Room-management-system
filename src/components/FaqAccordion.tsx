"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQS = [
  {
    q: "What is RentSathi?",
    a: "RentSathi is an all-in-one rental management and property accounting platform built for landlords, apartments, hostels, commercial buildings, and property management companies across Nepal.",
  },
  {
    q: "How do I register as a property owner?",
    a: "Click Get Started, complete the Property Owner registration form, verify your email with the 6-digit verification code, and submit your application. Once approved by our team, you receive your login credentials by email.",
  },
  {
    q: "Can tenants register independently?",
    a: "No. For security and privacy, tenant accounts are created by your property owner. Tenants receive their credentials from their landlord and sign in directly through Tenant Login.",
  },
  {
    q: "Can I use my own Fonepay QR code?",
    a: "Yes. Every property owner can upload their own Fonepay QR code — and even assign separate QR codes for different properties. Rent payments go directly into your registered bank account.",
  },
  {
    q: "Does RentSathi calculate electricity and water charges automatically?",
    a: "Yes. Simply enter the previous and current meter readings and rate per unit. RentSathi calculates consumed units and adds them cleanly to your itemized monthly invoice.",
  },
  {
    q: "Can I manage multiple properties and staff members?",
    a: "Yes. Manage unlimited buildings, floors, and rental units under one owner account, and assign property-specific managers, accountants, collection officers, and maintenance staff.",
  },
  {
    q: "What happens when my free trial or subscription expires?",
    a: "Your properties, tenant records, invoices, and financial history are never deleted. You can renew or upgrade your plan at any time to continue full operations.",
  },
];

export function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="divide-y divide-[#E2E8F0] rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
      {FAQS.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={item.q}>
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left hover:bg-[#F8FAFC] transition-colors"
            >
              <span className="font-semibold text-[#101828] text-sm md:text-base">{item.q}</span>
              <ChevronDown
                className={`w-5 h-5 text-[#64748B] shrink-0 transition-transform duration-200 ${
                  isOpen ? "rotate-180 text-[#0F766E]" : ""
                }`}
              />
            </button>
            {isOpen && (
              <div className="px-6 pb-5 text-sm text-[#475569] leading-relaxed">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
