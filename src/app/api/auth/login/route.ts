import { z } from "zod";
import { createSupabaseServerAuthClient } from "@/lib/supabase/server-auth";
import { handle, HttpError, jsonBody, ok } from "@/lib/api/http";
import { requestIp, safeNextPath } from "@/lib/auth/api";
import { recordSecurityAudit } from "@/lib/auth/audit-log";
import { getAuthContext } from "@/lib/auth/session";

const Body = z.object({ email: z.email(), password: z.string().min(1).max(128), next: z.string().optional() }).strip();

export async function POST(request: Request) {
  return handle(async () => {
    const body = Body.parse(await jsonBody(request));
    const auth = await createSupabaseServerAuthClient();
    const result = await auth.auth.signInWithPassword({ email: body.email, password: body.password });
    if (result.error) throw new HttpError(401, "INVALID_CREDENTIALS", "Email atau kata sandi tidak sesuai.");
    const context = await getAuthContext();
    if (!context) throw new HttpError(401, "UNAUTHORIZED", "Sesi masuk tidak dapat diverifikasi.");
    await recordSecurityAudit({
      orgId: context.activeMembership?.org_id, actorUserId: context.user.id,
      actorRole: context.role ?? "system", action: "AUTH_LOGIN", targetType: "user",
      targetId: context.user.id, ipAddress: requestIp(request),
    });
    return ok({
      redirect_to: context.isPlatformAdmin && !context.activeMembership ? "/admin" : safeNextPath(body.next),
      role: context.role,
    });
  });
}