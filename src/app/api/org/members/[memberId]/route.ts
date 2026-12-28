import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { handle, HttpError, jsonBody, ok, uuid } from "@/lib/api/http";
import { recordSecurityAudit } from "@/lib/auth/audit-log";
import { requireOrgRole } from "@/lib/auth/session";

const Body = z.strictObject({ role: z.enum(["org_owner", "qa_approver", "operator"]).optional(), is_active: z.boolean().optional() })
  .refine((value) => Object.keys(value).length > 0, "Pilih peran atau status anggota.");

export async function PATCH(request: Request, route: { params: Promise<{ memberId: string }> }) {
  return handle(async () => {
    const context = await requireOrgRole(["org_owner"]);
    const memberId = uuid((await route.params).memberId);
    const input = Body.parse(await jsonBody(request));
    const db = createServiceClient();
    const { data: member, error } = await db.from("organization_members")
      .select("id,org_id,user_id,role,is_active")
      .eq("id", memberId)
      .eq("org_id", context.activeMembership!.org_id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!member) throw new HttpError(404, "NOT_FOUND", "Anggota tidak ditemukan.");
    const losesOwner = member.role === "org_owner" && member.is_active &&
      ((input.role !== undefined && input.role !== "org_owner") || input.is_active === false);
    if (losesOwner) {
      const { count, error: countError } = await db.from("organization_members")
        .select("id", { count: "exact", head: true })
        .eq("org_id", member.org_id)
        .eq("role", "org_owner")
        .eq("is_active", true);
      if (countError) throw new Error(countError.message);
      if ((count ?? 0) <= 1) throw new HttpError(409, "LAST_ORG_OWNER", "Pemilik aktif terakhir tidak dapat diturunkan perannya atau dinonaktifkan.");
    }
    const updated = await db.from("organization_members")
      .update({ ...input, updated_at: new Date().toISOString() })
      .eq("id", member.id)
      .eq("org_id", member.org_id)
      .select("id,org_id,user_id,role,is_active")
      .single();
    if (updated.error) throw new Error(updated.error.message);
    await recordSecurityAudit({
      orgId: member.org_id,
      actorUserId: context.user.id,
      actorRole: context.role!,
      action: input.is_active === false ? "MEMBER_DEACTIVATED" : "MEMBER_ROLE_UPDATED",
      targetType: "organization_member",
      targetId: member.id,
      metadata: { role: updated.data.role, is_active: updated.data.is_active },
    });
    return ok(updated.data);
  });
}