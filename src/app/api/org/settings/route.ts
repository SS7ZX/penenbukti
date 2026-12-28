import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { handle, HttpError, jsonBody, ok } from "@/lib/api/http";
import { recordSecurityAudit } from "@/lib/auth/audit-log";
import { requireAuth, requireOrgRole } from "@/lib/auth/session";

const PatchBody = z.strictObject({
  name: z.string().trim().min(2).max(120).optional(),
  business_category: z.string().trim().min(2).max(100).optional(),
  allow_owner_self_approve: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0, "Pilih minimal satu pengaturan.");

export async function GET() {
  return handle(async () => {
    const context = await requireAuth();
    if (!context.activeMembership || !context.organization || context.organization.status !== "ACTIVE") {
      throw new HttpError(403, "FORBIDDEN", "Tidak ada organisasi aktif yang dapat dikelola.");
    }
    const { data, error } = await createServiceClient()
      .from("organizations")
      .select("id,slug,name,business_category,plan_tier,monthly_batch_quota,allow_owner_self_approve,status,is_demo,created_at,updated_at")
      .eq("id", context.activeMembership.org_id)
      .single();
    if (error) throw new Error(error.message);
    return ok(data);
  });
}

export async function PATCH(request: Request) {
  return handle(async () => {
    const context = await requireOrgRole(["org_owner"]);
    const input = PatchBody.parse(await jsonBody(request));
    const updated = await createServiceClient()
      .from("organizations")
      .update({ ...input, updated_at: new Date().toISOString() })
      .eq("id", context.activeMembership!.org_id)
      .select("id,slug,name,business_category,plan_tier,monthly_batch_quota,allow_owner_self_approve,status,is_demo")
      .single();
    if (updated.error) throw new Error(updated.error.message);
    await recordSecurityAudit({
      orgId: context.activeMembership!.org_id,
      actorUserId: context.user.id,
      actorRole: context.role!,
      action: "ORG_SETTINGS_CHANGED",
      targetType: "organization",
      targetId: context.activeMembership!.org_id,
      metadata: { changed_fields: Object.keys(input) },
    });
    return ok(updated.data);
  });
}