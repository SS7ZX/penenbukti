import { connection } from "next/server";
import { handle, HttpError, ok } from "@/lib/api/http";
import { canPerform } from "@/lib/auth/permissions";
import { getAuthContext } from "@/lib/auth/session";
import type { PermissionAction } from "@/types/auth";

const ACTIONS: PermissionAction[] = [
  "batch:create", "batch:view_raw", "batch:analyze", "batch:clarify_metadata",
  "batch:ack_allergen", "batch:ack_injection", "batch:approve", "batch:download_pdf",
  "order:view", "order:update_fulfillment", "team:manage", "org:settings", "admin:platform",
];

export async function GET() {
  await connection();
  return handle(async () => {
    const context = await getAuthContext();
    if (!context) throw new HttpError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
    if (context.organization?.status === "SUSPENDED") {
      throw new HttpError(403, "FORBIDDEN", "Organisasi sedang ditangguhkan.");
    }
    const permissions = Object.fromEntries(ACTIONS.map((action) => [
      action,
      canPerform(context.role, action, {
        allowOwnerSelfApprove: context.organization?.allow_owner_self_approve,
        isSandbox: false,
      }),
    ]));
    return ok({
      user: { id: context.user.id, email: context.profile.email, full_name: context.profile.full_name },
      is_platform_admin: context.isPlatformAdmin,
      active_organization: context.organization,
      active_role: context.role,
      memberships: context.memberships,
      permissions,
    });
  });
}