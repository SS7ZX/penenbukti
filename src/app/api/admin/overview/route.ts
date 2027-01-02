import { connection } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { handle, ok } from "@/lib/api/http";
import { hasEnv } from "@/lib/config/env";
import { requirePlatformAdmin } from "@/lib/auth/session";
import { checkGeminiHealth } from "@/lib/ai/gemini-diagnostics";

export async function GET() {
  await connection();
  return handle(async () => {
    await requirePlatformAdmin();
    const db = createServiceClient();
    const [tenants, activeTenants, suspendedTenants, batches, passports, injections, paidOrders] = await Promise.all([
      db.from("organizations").select("id", { count: "exact", head: true }),
      db.from("organizations").select("id", { count: "exact", head: true }).eq("status", "ACTIVE"),
      db.from("organizations").select("id", { count: "exact", head: true }).eq("status", "SUSPENDED"),
      db.from("batches").select("id", { count: "exact", head: true }).eq("is_sandbox", false),
      db.from("published_passports").select("id", { count: "exact", head: true }).eq("is_sandbox", false),
      db.from("security_audit_logs").select("id", { count: "exact", head: true }).eq("action", "PROMPT_INJECTION_QUARANTINED"),
      db.from("sample_orders").select("id", { count: "exact", head: true }).eq("payment_status", "PAID"),
    ]);
    for (const result of [tenants, activeTenants, suspendedTenants, batches, passports, injections, paidOrders]) {
      if (result.error) throw new Error(result.error.message);
    }
    return ok({
      tenants: tenants.count ?? 0,
      active_tenants: activeTenants.count ?? 0,
      suspended_tenants: suspendedTenants.count ?? 0,
      batches: batches.count ?? 0,
      published_passports: passports.count ?? 0,
      quarantined_injections: injections.count ?? 0,
      paid_sample_orders: paidOrders.count ?? 0,
      checks: { gemini: await checkGeminiHealth() },
      integrations: {
        supabase: hasEnv("NEXT_PUBLIC_SUPABASE_URL") && hasEnv("SUPABASE_SERVICE_ROLE_KEY"),
        midtrans: hasEnv("MIDTRANS_SERVER_KEY"),
        resend: hasEnv("RESEND_API_KEY"),
        telegram: hasEnv("TELEGRAM_BOT_TOKEN") && hasEnv("TELEGRAM_CHAT_ID"),
      },
    });
  });
}