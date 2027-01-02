import { connection } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { hasEnv } from "@/lib/config/env";
import { checkGeminiHealth } from "@/lib/ai/gemini-diagnostics";
import { ok } from "@/lib/api/http";

export async function GET() {
  await connection();
  const [supabase, gemini] = await Promise.all([
    (async () => {
      try {
        if (!(await createServiceClient().from("batches").select("id").limit(1)).error) return "ok";
      } catch {}
      return "unavailable";
    })(),
    checkGeminiHealth(),
  ]);
  return ok({
    supabase,
    geminiConfigured: gemini.status === "ok",
    midtransConfigured: hasEnv("MIDTRANS_SERVER_KEY"),
    resendConfigured: hasEnv("RESEND_API_KEY"),
    telegramConfigured: hasEnv("TELEGRAM_BOT_TOKEN") && hasEnv("TELEGRAM_CHAT_ID"),
    gemini,
  });
}
