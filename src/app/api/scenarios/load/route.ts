import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { handle, jsonBody, ok } from "@/lib/api/http";
import { createBatch, startAudit } from "@/lib/api/batch-service";
import { SCENARIOS } from "@/lib/scenarios/definitions";
import { enforceMonthlyBatchQuota, getAuthContext, getBatchCreateContext } from "@/lib/auth/session";
import { getOrCreateSandboxSessionId } from "@/lib/auth/sandbox-cookie";
import { requestIp } from "@/lib/auth/api";
import { enforceSandboxRateLimit, recordSandboxCreationAudit } from "@/lib/security/rate-limit";
import { hasEnv } from "@/lib/config/env";

export const maxDuration = 300;
export async function POST(req: Request) {
  return handle(async () => {
    const { scenario_key, force_sandbox } = z.object({
      scenario_key: z.enum(["s1", "s2", "s3"]),
      force_sandbox: z.boolean().optional(),
    }).strict().parse(await jsonBody(req));
    const scenario = SCENARIOS[scenario_key];
    const meta = {
      product_name: scenario.product_name,
      producer_name: scenario.producer_name,
      buyer_email: scenario.buyer_email,
      storage_instructions: scenario.storage_instructions,
    };
    const { files } = scenario;
    const uploads = await Promise.all((["receipt", "production_log", "certificate"] as const).map(async (slot) => ({
      slot, name: path.basename(files[slot]), mime: "application/pdf", bytes: await readFile(path.join(process.cwd(), "public/scenarios", files[slot])),
    })));
    const authConfigured = hasEnv("NEXT_PUBLIC_SUPABASE_URL") && hasEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY") && hasEnv("SUPABASE_SERVICE_ROLE_KEY");
    const context = authConfigured ? await getAuthContext() : null;
    const ipAddress = requestIp(req);
    let sandboxSessionId: string | null = null;
    let ownership: { orgId?: string | null; userId?: string | null; sandboxSessionId?: string | null };
    if (context && !force_sandbox) {
      const allowed = await getBatchCreateContext(context);
      await enforceMonthlyBatchQuota(allowed.orgId);
      ownership = { orgId: allowed.orgId, userId: allowed.context.user.id };
    } else {
      sandboxSessionId = await getOrCreateSandboxSessionId();
      await enforceSandboxRateLimit(sandboxSessionId, ipAddress);
      ownership = { sandboxSessionId };
    }
    const id = await createBatch({ ...meta, scenario_key }, uploads, ownership);
    if (sandboxSessionId) await recordSandboxCreationAudit(sandboxSessionId, ipAddress, id);
    await startAudit(id, "DRAFT");
    return ok({ batch_id: id }, 201);
  });
}
