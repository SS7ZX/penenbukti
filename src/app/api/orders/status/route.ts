import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { handle, HttpError, ok } from "@/lib/api/http";

export async function GET(request: Request) {
  return handle(async () => {
    const params = new URL(request.url).searchParams;
    const parsed = z.object({ order_id: z.string().min(1).max(100), token: z.string().regex(/^[0-9a-f]{64}$/i) }).safeParse({
      order_id: params.get("order_id"),
      token: params.get("token"),
    });
    if (!parsed.success) throw new HttpError(400, "INVALID_INPUT", "Tautan pemeriksaan pesanan tidak valid.");
    const { data: order, error } = await createServiceClient()
      .from("sample_orders")
      .select("order_id,order_lookup_token_hash,payment_status,fulfillment_status,tracking_number,paid_at,quantity_packs,gross_amount")
      .eq("order_id", parsed.data.order_id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!order) throw new HttpError(404, "NOT_FOUND", "Pesanan tidak ditemukan.");
    const actual = createHash("sha256").update(parsed.data.token).digest();
    const expected = Buffer.from(order.order_lookup_token_hash, "hex");
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      throw new HttpError(403, "FORBIDDEN", "Tautan pemeriksaan pesanan tidak valid.");
    }
    return ok({
      order_id: order.order_id,
      payment_status: order.payment_status,
      fulfillment_status: order.fulfillment_status,
      tracking_number: order.tracking_number,
      paid_at: order.paid_at,
      quantity_packs: order.quantity_packs,
      gross_amount: order.gross_amount,
    });
  });
}