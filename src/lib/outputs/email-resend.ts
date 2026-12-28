import "server-only";
import { Resend } from "resend";
import { logError } from "../utils/logger";
import { sendTelegram } from "./telegram-notify";

export async function sendEmail(to: string, subject: string, text: string) {
  if (process.env.RESEND_API_KEY) {
    try {
      const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({ from: process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev", to, subject, text });
      if (!error) return { status: "SENT" as const, preview: text };
      logError("email", new Error(error.message));
    } catch (error) {
      logError("email", error);
    }
  }
  const notified = await sendTelegram(`Email belum terkirim. Draf: ${subject}\n\n${text}`);
  return { status: notified ? ("FALLBACK_TELEGRAM" as const) : ("PREVIEW_LOGGED" as const), preview: text };
}

export const offerEmail = (product: string, link: string, pdfLink: string) =>
  `Yth. Tim Pembelian,\n\nKami menawarkan ${product}. Paspor batch dapat diperiksa di ${link} dan diunduh di ${pdfLink}.\n\nIni pra-audit internal produsen, bukan sertifikasi resmi.\n\nSalam.`;
