import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { handle, HttpError, jsonBody, must, ok } from "@/lib/api/http";
import { findPassport } from "@/lib/api/passport";
import { randomCode } from "@/lib/api/batch-service";
import { logger } from "@/lib/ai/agent-orchestrator";
import { createSnapTransaction } from "@/lib/outputs/midtrans";
import { logError } from "@/lib/utils/logger";
import { createHash, randomBytes } from "node:crypto";

const name = z.string().trim().min(1).max(100);
const Body = z.strictObject({ public_code: z.string(), buyer_name: name, buyer_company: name, buyer_email: z.email(), quantity_packs: z.number().int().min(1).max(100) });

export async function POST(req: Request) {
  return handle(async () => {
    const b = Body.parse(await jsonBody(req));
    const { passport, valid } = await findPassport(b.public_code);
    if (!valid) throw new HttpError(409, "Integritas paspor tidak valid.");
    const db = createServiceClient(), orderId = `ORD-${Date.now()}-${randomCode()}`, amount = b.quantity_packs * 75000;
    const lookupToken = randomBytes(32).toString("hex");
    const lookupTokenHash = createHash("sha256").update(lookupToken).digest("hex");
    const since = new Date(Date.now() - 3_600_000).toISOString();
    const { count, error: countError } = await db.from("sample_orders").select("id", { count: "exact", head: true }).eq("passport_id", passport.id).gte("created_at", since);
    if (countError) throw new Error(countError.message);
    if ((count ?? 0) >= 20) throw new HttpError(429, "Terlalu banyak pesanan untuk paspor ini. Coba lagi nanti.");
    must(await db.from("sample_orders").insert({
      ...b,
      passport_id: passport.id,
      org_id: passport.org_id,
      order_id: orderId,
      gross_amount: amount,
      order_lookup_token_hash: lookupTokenHash,
    }).select("id"));
    try {
      const snap = await createSnapTransaction(orderId, amount, b.buyer_name, b.buyer_email);
      must(await db.from("sample_orders").update({ snap_token: snap.token, redirect_url: snap.redirect_url }).eq("order_id", orderId).select("id"));
      try {
        const run = await logger(db, passport.batch_id);
        await run(
          "create_sample_invoice",
          "Membuat transaksi sampel Midtrans Sandbox",
          async () => undefined,
          { order_id: orderId, quantity_packs: b.quantity_packs, gross_amount: amount },
        );
      } catch (logErr) {
        logError("order-activity-log", logErr);
      }
      return ok({ order_id: orderId, snap_token: snap.token, redirect_url: snap.redirect_url, gross_amount: amount, lookup_token: lookupToken }, 201);
    } catch (error) {
      const failed = await db.from("sample_orders").update({ payment_status: "FAILED" }).eq("order_id", orderId);
      if (failed.error) throw new Error(`Midtrans gagal dan status pesanan gagal diperbarui: ${failed.error.message}`);
      if (error instanceof HttpError) throw error;
      throw new HttpError(502, "Pembayaran sandbox belum tersedia. Periksa konfigurasi Midtrans.");
    }
  });
}
