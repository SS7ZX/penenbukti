import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { handle, HttpError, jsonBody, must, ok } from "@/lib/api/http";
import { mapPaymentStatus, verifyMidtransSignature } from "@/lib/outputs/midtrans";
import { sendTelegram } from "@/lib/outputs/telegram-notify";
import { sendEmail } from "@/lib/outputs/email-resend";
import { recordSecurityAudit } from "@/lib/auth/audit-log";

const Body = z.strictObject({ order_id: z.string(), status_code: z.string(), gross_amount: z.string(), signature_key: z.string(), transaction_status: z.string(), fraud_status: z.string().optional(), payment_type: z.string().optional() });

export async function POST(req: Request) {
  return handle(async () => {
    const b = Body.parse(await jsonBody(req));
    if (!verifyMidtransSignature(b.order_id, b.status_code, b.gross_amount, b.signature_key)) throw new HttpError(403, "Signature tidak valid.");
    const db = createServiceClient();
    const order = must(await db.from("sample_orders").select("*").eq("order_id", b.order_id).maybeSingle());
    if (Number(b.gross_amount) !== order.gross_amount) throw new HttpError(409, "Nominal tidak cocok.");
    const status = mapPaymentStatus(b.transaction_status, b.fraud_status);
    if (status === "PENDING") return ok({ status });
    // Only the request that moves the order out of PENDING sends notifications.
    const changed = must(await db.from("sample_orders").update({ payment_status: status, payment_type: b.payment_type ?? null, paid_at: status === "PAID" ? new Date().toISOString() : null }).eq("order_id", b.order_id).eq("payment_status", "PENDING").select("id,org_id"));
    if (changed.length) {
      await recordSecurityAudit({
        orgId: order.org_id,
        actorRole: "system",
        action: "ORDER_PAYMENT_UPDATED",
        targetType: "sample_order",
        targetId: order.id,
        metadata: { payment_status: status },
      });
    }
    if (changed.length && status === "PAID") {
      const passport = must(await db.from("published_passports").select("batch_id,canonical_payload").eq("id", order.passport_id).single());
      const batchUpdate = await db.from("batches").update({ status: "SAMPLE_ORDERED" }).eq("id", passport.batch_id).eq("status", "PUBLISHED");
      if (batchUpdate.error) throw new Error(batchUpdate.error.message);
      const message = `Pesanan sampel ${order.order_id} dibayar oleh ${order.buyer_name} (${order.buyer_company}). Produk: ${passport.canonical_payload.product_name}. Total: Rp ${order.gross_amount}. Waktu: ${new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB.`;
      const telegram = await sendTelegram(message);
      const mail = await sendEmail(order.buyer_email, "Konfirmasi pesanan sampel", message);
      const notificationUpdate = await db.from("sample_orders").update({ telegram_notified: telegram, email_notified: mail.status === "SENT" }).eq("order_id", order.order_id);
      if (notificationUpdate.error) throw new Error(notificationUpdate.error.message);
    }
    return ok({ status });
  });
}
