import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { handle, HttpError, jsonBody, ok } from "@/lib/api/http";
import { recordSecurityAudit } from "@/lib/auth/audit-log";
import { requireOrgRole } from "@/lib/auth/session";

const Body = z.strictObject({
  fulfillment_status: z.enum(["UNFULFILLED", "PREPARING", "SHIPPED", "DELIVERED"]),
  tracking_number: z.string().trim().max(100).nullable().optional(),
});
const NEXT_STATUS: Record<string, string[]> = {
  UNFULFILLED: ["PREPARING"],
  PREPARING: ["SHIPPED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
};

export async function PATCH(request: Request, route: { params: Promise<{ orderId: string }> }) {
  return handle(async () => {
    const context = await requireOrgRole(["operator", "org_owner"]);
    const { orderId } = await route.params;
    const input = Body.parse(await jsonBody(request));
    const db = createServiceClient();
    const { data: order, error } = await db.from("sample_orders")
      .select("id,org_id,payment_status,fulfillment_status")
      .eq("order_id", orderId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!order || order.org_id !== context.activeMembership!.org_id) {
      throw new HttpError(404, "NOT_FOUND", "Pesanan tidak ditemukan.");
    }
    if (order.payment_status !== "PAID") {
      throw new HttpError(409, "ORDER_NOT_PAID", "Pesanan hanya dapat diproses setelah pembayaran terkonfirmasi.");
    }
    if (!NEXT_STATUS[order.fulfillment_status]?.includes(input.fulfillment_status)) {
      throw new HttpError(409, "INVALID_FULFILLMENT_TRANSITION", "Perubahan status pengiriman tidak sesuai urutan.");
    }
    if (input.fulfillment_status === "SHIPPED" && !input.tracking_number?.trim()) {
      throw new HttpError(400, "TRACKING_REQUIRED", "Nomor resi wajib diisi sebelum pesanan dikirim.");
    }
    const updated = await db.from("sample_orders").update({
      fulfillment_status: input.fulfillment_status,
      tracking_number: input.tracking_number?.trim() || null,
      updated_by: context.user.id,
      updated_at: new Date().toISOString(),
    }).eq("id", order.id).eq("org_id", context.activeMembership!.org_id).select("order_id,fulfillment_status,tracking_number").single();
    if (updated.error) throw new Error(updated.error.message);
    await recordSecurityAudit({
      orgId: context.activeMembership!.org_id,
      actorUserId: context.user.id,
      actorRole: context.role!,
      action: "ORDER_STATUS_UPDATED",
      targetType: "sample_order",
      targetId: order.id,
      metadata: { fulfillment_status: input.fulfillment_status },
    });
    return ok(updated.data);
  });
}