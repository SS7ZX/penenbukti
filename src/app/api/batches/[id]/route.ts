import { createServiceClient } from "@/lib/supabase/server";
import { handle, must, ok, uuid } from "@/lib/api/http";
import { resolveBatchAccess } from "@/lib/auth/session";
import { canPerform } from "@/lib/auth/permissions";
import type { PermissionAction } from "@/types/auth";

export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const id = uuid((await ctx.params).id);
    const access = await resolveBatchAccess(id);
    const db = createServiceClient();
    const batch = access.batch;
    const documents = must(await db.from("batch_documents").select("id,doc_type,original_filename,visual_quality_status,extracted_json,revision_number").eq("batch_id", id).eq("is_active", true));
    const logs = must(await db.from("agent_activity_logs").select("*").eq("batch_id", id).order("step_order").order("created_at"));
    const findings = must(await db.from("compliance_findings").select("*").eq("batch_id", id).order("rule_code"));
    const { data: passport } = await db.from("published_passports").select("id,public_code,email_delivery_status,approved_at").eq("batch_id", id).maybeSingle();
    const orders = passport ? must(await db.from("sample_orders").select("order_id,payment_status,quantity_packs,created_at").eq("passport_id", passport.id)) : [];
    const actions: PermissionAction[] = [
      "batch:view_raw", "batch:analyze", "batch:clarify_metadata",
      "batch:ack_allergen", "batch:ack_injection", "batch:approve", "batch:download_pdf",
    ];
    const allowedActions = Object.fromEntries(actions.map((action) => [
      action,
      canPerform(access.role, action, {
        allowOwnerSelfApprove: access.allowOwnerSelfApprove,
        isSandbox: access.isSandbox,
      }),
    ]));
    return ok({ batch, documents, logs, findings, passport, orders, actor: { role: access.role, is_sandbox: access.isSandbox }, allowed_actions: allowedActions });
  });
}
