import { connection } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { hasEnv } from "@/lib/config/env";
import { ok } from "@/lib/api/http";

export async function GET() {
  await connection();
  let supabase = "unavailable";
  try { if (!(await createServiceClient().from("batches").select("id").limit(1)).error) supabase = "ok"; } catch {}
  return ok({ supabase, geminiConfigured: hasEnv("GEMINI_API_KEY") && hasEnv("GEMINI_MODEL"), midtransConfigured: hasEnv("MIDTRANS_SERVER_KEY"), resendConfigured: hasEnv("RESEND_API_KEY"), telegramConfigured: hasEnv("TELEGRAM_BOT_TOKEN") && hasEnv("TELEGRAM_CHAT_ID") });
}
