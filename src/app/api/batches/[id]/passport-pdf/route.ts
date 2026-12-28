import { createServiceClient } from "@/lib/supabase/server";
import { handle, HttpError, uuid } from "@/lib/api/http";
import { generatePassportPdf } from "@/lib/outputs/pdf-generator";
import { verifySha256 } from "@/lib/security/sha256";
import { appUrl } from "@/lib/config/env";
import { resolveBatchAccess } from "@/lib/auth/session";
import { canPerform } from "@/lib/auth/permissions";

export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const id = uuid((await ctx.params).id);
    const access = await resolveBatchAccess(id);
    if (!canPerform(access.role, "batch:download_pdf", {
      allowOwnerSelfApprove: access.allowOwnerSelfApprove,
      isSandbox: access.isSandbox,
    }).allowed) {
      throw new HttpError(403, "FORBIDDEN", "Peran Anda tidak dapat mengunduh paspor.");
    }
    const { data } = await createServiceClient().from("published_passports").select("canonical_payload,payload_sha256").eq("batch_id", id).maybeSingle();
    if (!data) throw new HttpError(409, "Paspor belum diterbitkan.");
    if (!verifySha256(data.canonical_payload, data.payload_sha256)) throw new HttpError(409, "Integritas paspor tidak valid.");
    const pdf = await generatePassportPdf(data.canonical_payload, data.payload_sha256, appUrl());
    return new Response(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="Paspor-Batch-${data.canonical_payload.batch_code}.pdf"` } });
  });
}
