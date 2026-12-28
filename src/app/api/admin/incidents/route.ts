import { connection } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { handle, ok, uuid } from "@/lib/api/http";
import { requirePlatformAdmin } from "@/lib/auth/session";

const FILTERABLE_ACTIONS = [
  "PROMPT_INJECTION_QUARANTINED", "INJECTION_ACKNOWLEDGED", "APPROVAL_BLOCKED_SOD",
  "SELF_APPROVED_BY_OWNER", "BATCH_APPROVED", "AUTH_LOGIN", "AUTH_REGISTER",
] as const;

export async function GET(request: Request) {
  await connection();
  return handle(async () => {
    await requirePlatformAdmin();
    const params = new URL(request.url).searchParams;
    const rawOrgId = params.get("org_id");
    const rawAction = params.get("action");
    const orgId = rawOrgId ? uuid(z.uuid().parse(rawOrgId)) : null;
    const action = rawAction ? z.enum(FILTERABLE_ACTIONS).parse(rawAction) : null;
    const parsedLimit = z.coerce.number().int().min(1).max(100).default(100).parse(params.get("limit") ?? undefined);
    let query = createServiceClient().from("security_audit_logs")
      .select("id,org_id,actor_user_id,actor_role,action,target_type,target_id,ip_hash,metadata_sanitized,created_at")
      .order("created_at", { ascending: false })
      .limit(parsedLimit);
    if (orgId) query = query.eq("org_id", orgId);
    if (action) query = query.eq("action", action);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return ok(data);
  });
}