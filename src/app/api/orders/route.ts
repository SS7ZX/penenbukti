import { connection } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { handle, ok } from "@/lib/api/http";
import { requireOrgRole } from "@/lib/auth/session";

export async function GET() {
  await connection();
  return handle(async () => {
    const context = await requireOrgRole(["operator", "qa_approver", "org_owner"]);
    const { data, error } = await createServiceClient()
      .from("sample_orders")
      .select("id,passport_id,public_code,order_id,buyer_name,buyer_company,buyer_email,quantity_packs,gross_amount,payment_status,fulfillment_status,tracking_number,payment_type,telegram_notified,email_notified,paid_at,created_at,updated_at")
      .eq("org_id", context.activeMembership!.org_id)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return ok(data);
  });
}