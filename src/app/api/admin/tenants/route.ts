import { connection } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { handle, ok } from "@/lib/api/http";
import { requirePlatformAdmin } from "@/lib/auth/session";

function currentMonthBoundsWib(): { start: string; end: string } {
  const wib = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const start = new Date(Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), 1) - 7 * 60 * 60 * 1000);
  const end = new Date(Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth() + 1, 1) - 7 * 60 * 60 * 1000);
  return { start: start.toISOString(), end: end.toISOString() };
}

export async function GET() {
  await connection();
  return handle(async () => {
    await requirePlatformAdmin();
    const db = createServiceClient();
    const { data: organizations, error } = await db.from("organizations")
      .select("id,slug,name,business_category,plan_tier,monthly_batch_quota,allow_owner_self_approve,status,is_demo,created_at")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    const { start, end } = currentMonthBoundsWib();
    const result = await Promise.all((organizations ?? []).map(async (org) => {
      const [members, batches] = await Promise.all([
        db.from("organization_members").select("id", { count: "exact", head: true }).eq("org_id", org.id).eq("is_active", true),
        db.from("batches").select("id", { count: "exact", head: true }).eq("org_id", org.id).eq("is_sandbox", false).gte("created_at", start).lt("created_at", end),
      ]);
      if (members.error) throw new Error(members.error.message);
      if (batches.error) throw new Error(batches.error.message);
      return { ...org, active_member_count: members.count ?? 0, monthly_batch_usage: batches.count ?? 0 };
    }));
    return ok(result);
  });
}