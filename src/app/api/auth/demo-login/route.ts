import { z } from "zod";
import { createSupabaseServerAuthClient } from "@/lib/supabase/server-auth";
import { handle, HttpError, jsonBody, ok } from "@/lib/api/http";
import { requestIp } from "@/lib/auth/api";
import { recordSecurityAudit } from "@/lib/auth/audit-log";
import { getAuthContext } from "@/lib/auth/session";
import { demoModeEnabled, getDemoSeedPassword } from "@/lib/config/env";

const presets = ["super_admin", "org_owner", "qa_approver", "operator", "org_b_owner"] as const;
const DEMO_EMAILS: Record<(typeof presets)[number], string> = {
  super_admin: "admin@panenbukti.demo",
  org_owner: "owner@nusaloka.demo",
  qa_approver: "qa@nusaloka.demo",
  operator: "operator@nusaloka.demo",
  org_b_owner: "owner@madulestari.demo",
};

export async function POST(request: Request) {
  return handle(async () => {
    if (!demoModeEnabled()) throw new HttpError(404, "NOT_FOUND", "Masuk demo tidak tersedia.");
    const { preset } = z.object({ preset: z.enum(presets) }).parse(await jsonBody(request));
    const auth = await createSupabaseServerAuthClient();
    const result = await auth.auth.signInWithPassword({ email: DEMO_EMAILS[preset], password: getDemoSeedPassword() });
    if (result.error) throw new HttpError(503, "DEMO_UNAVAILABLE", "Akun demo belum disiapkan. Hubungi pengelola aplikasi.");
    const context = await getAuthContext();
    if (!context) throw new HttpError(401, "UNAUTHORIZED", "Sesi demo tidak dapat diverifikasi.");
    await recordSecurityAudit({
      orgId: context.activeMembership?.org_id, actorUserId: context.user.id,
      actorRole: context.role ?? "system", action: "AUTH_LOGIN", targetType: "user",
      targetId: context.user.id, ipAddress: requestIp(request), metadata: { demo_preset: preset },
    });
    return ok({
      redirect_to: context.isPlatformAdmin && !context.activeMembership ? "/admin" : "/dashboard",
      role: context.role,
    });
  });
}