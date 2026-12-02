import { bookingReference, emailLayout, escapeHtml, journeySummary } from "./email.helpers.js";

/** Sent when the office resends a customer's job-end code (e.g. they lost it). */
export function jobEndCodeEmail({ booking }) {
  return {
    subject: `Your job-end code - ${bookingReference(booking)}`,
    html: emailLayout({
      title: "Your job-end code",
      preheader: `Job-end code for booking ${bookingReference(booking)}.`,
      content: `
      <p style="margin:0 0 14px;">Hello ${escapeHtml(booking.customerName)},</p>
      <p style="margin:0 0 14px;">As requested, here is the job-end code for booking <b style="color:#0f172a;">${bookingReference(booking)}</b>.</p>
      <div style="margin:18px 0;padding:18px;background:#fef9c3;border:1px solid #facc15;border-radius:14px;text-align:center;">
        <p style="margin:0 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#854d0e;font-weight:700;">Your job-end code</p>
        <p style="margin:0 0 8px;font-size:32px;line-height:38px;letter-spacing:8px;font-weight:800;color:#0f172a;">${escapeHtml(booking.completionCode)}</p>
        <p style="margin:0;font-size:13px;color:#713f12;">Give this code to your driver only when you have arrived. Please don't share it before the ride ends.</p>
      </div>
      ${journeySummary(booking)}
      <p style="margin:0;">If you did not ask for this code, please contact us.</p>
      `,
    }),
  };
}
