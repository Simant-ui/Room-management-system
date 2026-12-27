import nodemailer from "nodemailer";

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASSWORD;

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE === "true" || port === 465,
    auth: { user, pass },
  });
}

export async function sendMail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ sent: boolean; error?: string }> {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn("[SMTP] Email not configured; skipping outbound email to", params.to);
    return { sent: false, error: "SMTP is not configured on this server." };
  }

  const from = process.env.EMAIL_FROM || `RentSathi <${process.env.SMTP_USER}>`;
  try {
    await transporter.sendMail({ from, to: params.to, subject: params.subject, html: params.html });
    return { sent: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "SMTP send failed";
    console.error("[SMTP] Error sending email:", message);
    return { sent: false, error: message };
  }
}

export function buildBrandedEmailHtml(title: string, bodyHtml: string): string {
  return `
  <div style="font-family:Inter,Arial,sans-serif;background:#F8FAFC;padding:32px 16px;color:#0F172A;">
    <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;">
      <div style="background:#0F766E;padding:20px 28px;color:#FFFFFF;">
        <h1 style="margin:0;font-size:20px;letter-spacing:-0.02em;">RentSathi</h1>
        <p style="margin:4px 0 0;font-size:12px;color:#CCFBF1;">Smart Rental Management, Simplified.</p>
      </div>
      <div style="padding:28px;">
        <h2 style="margin:0 0 16px;font-size:18px;color:#0F172A;">${title}</h2>
        ${bodyHtml}
      </div>
      <div style="background:#F8FAFC;padding:14px 28px;border-top:1px solid #E2E8F0;font-size:11px;color:#64748B;">
        RentSathi Self-Hosted ERP • Timezone: Asia/Kathmandu
      </div>
    </div>
  </div>`;
}
