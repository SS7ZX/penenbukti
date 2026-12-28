import "server-only";
import { createPublicClient } from "../supabase/public";
import { verifySha256 } from "../security/sha256";
import { HttpError, must } from "./http";

export async function findPassport(code: string) {
  if (!/^[A-Z0-9-]{5,40}$/.test(code)) throw new HttpError(404, "Paspor tidak ditemukan.");
  const passport = must(await createPublicClient().from("published_passports").select("id,batch_id,public_code,canonical_payload,payload_sha256,is_sandbox,self_approved_by_owner,org_id").eq("public_code", code).maybeSingle());
  return { passport, valid: verifySha256(passport.canonical_payload, passport.payload_sha256) };
}
