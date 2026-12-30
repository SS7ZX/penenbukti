import { connection } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { hasEnv } from "@/lib/config/env";
import { handle, HttpError, must, ok } from "@/lib/api/http";
import { createBatch, readUploads } from "@/lib/api/batch-service";
import { enforceMonthlyBatchQuota, getAuthContext, getBatchCreateContext, getOrCreateSandboxSessionId } from "@/lib/auth/session";
import { readVerifiedSandboxSessionId } from "@/lib/auth/sandbox-cookie";
import { requestIp } from "@/lib/auth/api";
import { enforceSandboxRateLimit, recordSandboxCreationAudit } from "@/lib/security/rate-limit";

export async function GET(request: Request) {
  await connection();
  return handle(async () => {
    const authConfigured = hasEnv("NEXT_PUBLIC_SUPABASE_URL")
      && hasEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY")
      && hasEnv("SUPABASE_SERVICE_ROLE_KEY");
    if (!authConfigured) return ok([]);
    const context = await getAuthContext();
    const db = createServiceClient();
    const isSandboxOnly = new URL(request.url).searchParams.get("sandbox") === "true";
    if (isSandboxOnly || !context) {
      const sessionId = await readVerifiedSandboxSessionId();
      if (!sessionId) return ok([]);
      const rows = must(await db.from("batches").select("id,batch_code,product_name,status,scenario_key,created_at,published_passports(public_code)").eq("is_sandbox", true).eq("sandbox_session_id", sessionId).order("created_at", { ascending: false }).limit(20));
      return ok(rows);
    }
    if (context.isPlatformAdmin) {
      throw new HttpError(403, "FORBIDDEN", "Admin platform tidak dapat melihat daftar batch tenant.");
    }
    if (!context.activeMembership || !context.organization || context.organization.status !== "ACTIVE") {
      throw new HttpError(403, "FORBIDDEN", "Pilih organisasi aktif untuk melihat daftar batch.");
    }
    const rows = must(await db.from("batches").select("id,batch_code,product_name,status,scenario_key,created_at,published_passports(public_code)").eq("org_id", context.activeMembership.org_id).eq("is_sandbox", false).order("created_at", { ascending: false }).limit(20));
    return ok(rows);
  });
}

const text = z.string().trim().max(200).optional();
const Meta = z.object({ product_name: text, producer_name: text, storage_instructions: text, buyer_email: z.union([z.literal(""), z.email()]).optional() });

export const maxDuration = 30;
export async function POST(req: Request) {
  return handle(async () => {
    if (!req.headers.get("content-type")?.includes("multipart/form-data")) throw new HttpError(415, "Gunakan multipart/form-data.");
    const form = await req.formData();
    const m = Meta.parse(Object.fromEntries([...form].filter(([, v]) => typeof v === "string")));
    const authConfigured = hasEnv("NEXT_PUBLIC_SUPABASE_URL") && hasEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY") && hasEnv("SUPABASE_SERVICE_ROLE_KEY");
    if (!authConfigured) {
      throw new HttpError(503, "SUPABASE_NOT_CONFIGURED", "Supabase belum dikonfigurasi di server.");
    }
    const userContext = await getAuthContext();
    const ownership = userContext
      ? await getBatchCreateContext(userContext)
      : { context: null, orgId: null };
    const ipAddress = requestIp(req);
    if (ownership.context) await enforceMonthlyBatchQuota(ownership.orgId);
    const sessionId = ownership.context ? null : await getOrCreateSandboxSessionId();
    if (sessionId) await enforceSandboxRateLimit(sessionId, ipAddress);
    const uploads = await readUploads(form);
    const id = await createBatch({
      product_name: m.product_name || "Produk tanpa nama",
      producer_name: m.producer_name || "Produsen belum diisi",
      buyer_email: m.buyer_email || null,
      storage_instructions: m.storage_instructions || null,
    }, uploads, {
      orgId: ownership.context ? ownership.orgId : null,
      userId: ownership.context?.user.id ?? null,
      sandboxSessionId: sessionId,
    });
    if (sessionId) await recordSandboxCreationAudit(sessionId, ipAddress, id);
    return ok({ batch_id: id }, 201);
  });
}
