import { createServiceClient } from "@/lib/supabase/server";
import { handle, must, ok, uuid } from "@/lib/api/http";
import { startAudit } from "@/lib/api/batch-service";
import { resolveBatchAccess } from "@/lib/auth/session";
import { canPerform } from "@/lib/auth/permissions";
import { HttpError } from "@/lib/api/http";

export const maxDuration = 300;
export async function POST(_: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const id = uuid((await ctx.params).id);
    const access = await resolveBatchAccess(id);
    if (!canPerform(access.role, "batch:analyze", { isSandbox: access.isSandbox }).allowed) {
      throw new HttpError(403, "FORBIDDEN", "Peran Anda tidak dapat menjalankan audit batch.");
    }
    const batch = must(await createServiceClient().from("batches").select("status,updated_at").eq("id", id).maybeSingle());
    // A killed serverless run leaves INGESTING behind; release it after the 300 s limit.
    if (batch.status === "INGESTING" && Date.now() - Date.parse(batch.updated_at) > 6 * 60_000) {
      must(await createServiceClient().from("batches").update({
        status: "FAILED_SYSTEM",
        error_message: "Audit sebelumnya terhenti sebelum selesai (melewati batas waktu server). Jalankan ulang audit.",
      }).eq("id", id).eq("status", "INGESTING").select("id"));
      batch.status = "FAILED_SYSTEM";
    }
    await startAudit(id, batch.status);
    return ok({ batch_id: id });
  });
}
