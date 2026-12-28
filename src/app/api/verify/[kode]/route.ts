import { handle, ok } from "@/lib/api/http";
import { findPassport } from "@/lib/api/passport";

export async function GET(_: Request, ctx: { params: Promise<{ kode: string }> }) {
  return handle(async () => {
    const { passport: p, valid } = await findPassport((await ctx.params).kode);
    return ok({
      integrity_valid: valid,
      passport: {
        canonical_payload: p.canonical_payload,
        payload_sha256: p.payload_sha256,
        is_sandbox: p.is_sandbox,
        self_approved_by_owner: p.self_approved_by_owner,
      },
    });
  });
}
