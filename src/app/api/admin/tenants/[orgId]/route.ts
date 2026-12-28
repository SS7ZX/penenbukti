import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { handle, HttpError, jsonBody, ok, uuid } from "@/lib/api/http";
import { recordSecurityAudit } from "@/lib/auth/audit-log";
import { demoAdminReadOnly } from "@/lib/config/env";
import { requirePlatformAdmin } from "@/lib/auth/session";

const Body = z.strictObject({
  status: z.enum(["ACTIVE", "SUSPENDED"]).optional(),
  plan_tier: z.enum(["FREE", "PRO", "COOPERATIVE"]).optional(),
  monthly_batch_quota: z.number().int().min(1).max(1_000_000).optional(),
}).refine((value) => Object.keys(value).length > 0, "Pilih minimal satu perubahan.");

export async function PATCH(request: Request, route: { params: Promise<{ orgId: string }> }) {
  return handle(async () => {
    const context = await requirePlatformAdmin();
    if (demoAdminReadOnly()) {
      throw new HttpError(403, "DEMO_ADMIN_READONLY", "Mode demo admin bersifat read-only untuk menjaga integritas pengujian juri.");
    }
    const orgId = uuid((await route.params).orgId);
    const input = Body.parse(await jsonBody(request));
    const updated = await createServiceClient().from("organizations")
      .update({ ...input, updated_at: new Date().toISOString() })
      .eq("id", orgId)
      .select("id,slug,name,plan_tier,monthly_batch_quota,status,is_demo")
      .maybeSingle();
    if (updated.error) throw new Error(updated.error.message);
    if (!updated.data) throw new HttpError(404, "NOT_FOUND", "Organisasi tidak ditemukan.");
    if (input.status) {
      await recordSecurityAudit({
        orgId, actorUserId: context.user.id, actorRole: "super_admin",
        action: input.status === "SUSPENDED" ? "TENANT_SUSPENDED" : "TENANT_REACTIVATED",
        targetType: "organization", targetId: orgId, metadata: { status: input.status },
      });
    }
    if (input.monthly_batch_quota !== undefined) {
      await recordSecurityAudit({
        orgId, actorUserId: context.user.id, actorRole: "super_admin",
        action: "TENANT_QUOTA_UPDATED", targetType: "organization", targetId: orgId,
        metadata: { monthly_batch_quota: input.monthly_batch_quota },
      });
    }
    return ok(updated.data);
  });
}