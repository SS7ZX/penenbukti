import { handle, HttpError } from "@/lib/api/http";
import { findPassport } from "@/lib/api/passport";
import { appUrl } from "@/lib/config/env";
import { generatePassportPdf } from "@/lib/outputs/pdf-generator";

export async function GET(_: Request, ctx: { params: Promise<{ kode: string }> }) {
  return handle(async () => {
    const { passport, valid } = await findPassport((await ctx.params).kode);
    if (!valid) throw new HttpError(409, "Integritas paspor tidak valid.");
    const safeBatchCode = String(passport.canonical_payload.batch_code ?? "batch")
      .replace(/[^A-Za-z0-9_-]/g, "") || "batch";
    const pdf = await generatePassportPdf(passport.canonical_payload, passport.payload_sha256, appUrl());
    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="Paspor-Batch-${safeBatchCode}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  });
}
