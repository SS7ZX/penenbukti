import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { handle, HttpError, jsonBody, must, ok, uuid } from "@/lib/api/http";
import { readUploads, saveDocument, startAudit, type Upload } from "@/lib/api/batch-service";
import { runRules } from "@/lib/ai/agent-orchestrator";
import { SCENARIOS } from "@/lib/scenarios/definitions";
import { resolveBatchAccess } from "@/lib/auth/session";
import { canPerform } from "@/lib/auth/permissions";
import { recordSecurityAudit } from "@/lib/auth/audit-log";

const FIELDS = ["supplier_name", "material_name", "lot_code", "purchase_date", "product_name", "batch_lot_ref", "production_date", "expiry_date", "certificate_number", "valid_until"] as const;
const Body = z.strictObject({
  buyer_email: z.email().optional(), storage_instructions: z.string().trim().min(1).max(200).optional(),
  declared_allergens: z.array(z.enum(["kacang_tanah", "kacang_pohon", "kedelai", "susu", "gluten", "wijen", "telur", "seafood"])).optional(),
  security_alert_acknowledged: z.boolean().optional(), use_scenario_revision: z.boolean().optional(),
  overrides: z.array(z.strictObject({ document_id: z.uuid(), field: z.enum(FIELDS), value: z.string().trim().min(1).max(200), human_verified: z.literal(true) })).optional(),
});

export const maxDuration = 300;
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const id = uuid((await ctx.params).id);
    const access = await resolveBatchAccess(id);
    if (!canPerform(access.role, "batch:clarify_metadata", { isSandbox: access.isSandbox }).allowed) {
      throw new HttpError(403, "FORBIDDEN", "Peran Anda tidak dapat mengubah klarifikasi batch.");
    }
    const db = createServiceClient();
    const batch = must(await db.from("batches").select("status,scenario_key").eq("id", id).maybeSingle());
    if (batch.status !== "BLOCKED_NEEDS_CLARIFICATION") throw new HttpError(409, "Klarifikasi hanya untuk batch yang tertahan.");
    let uploads: Upload[] = [];
    if (req.headers.get("content-type")?.includes("multipart/form-data")) {
      uploads = await readUploads(await req.formData());
      if (!uploads.length) throw new HttpError(400, "Pilih minimal satu berkas revisi.");
    } else {
      const { overrides = [], use_scenario_revision, ...meta } = Body.parse(await jsonBody(req));
      if (meta.declared_allergens && !canPerform(access.role, "batch:ack_allergen", {
        allowOwnerSelfApprove: access.allowOwnerSelfApprove, isSandbox: access.isSandbox,
      }).allowed) {
        throw new HttpError(403, "FORBIDDEN", "Hanya QA Approver yang dapat mengonfirmasi alergen.");
      }
      if (meta.security_alert_acknowledged === true && !canPerform(access.role, "batch:ack_injection", {
        allowOwnerSelfApprove: access.allowOwnerSelfApprove, isSandbox: access.isSandbox,
      }).allowed) {
        throw new HttpError(403, "FORBIDDEN", "Hanya QA Approver yang dapat mengakui peringatan keamanan.");
      }
      if (use_scenario_revision) {
        if (batch.scenario_key !== "s2") throw new HttpError(400, "Berkas revisi hanya tersedia untuk skenario 2.");
        uploads = await Promise.all((["receipt", "certificate"] as const).map(async (slot) => {
          const file = SCENARIOS.s2.revision[slot];
          return { slot, name: path.basename(file), mime: "application/pdf", bytes: await readFile(path.join(process.cwd(), "public/scenarios", file)) };
        }));
      }
      for (const o of overrides) {
        const doc = must(await db.from("batch_documents").select("extracted_json").eq("id", o.document_id).eq("batch_id", id).eq("is_active", true).maybeSingle());
        const json = doc.extracted_json ?? {};
        if (!json.unreadable_fields?.includes(o.field) && !(o.field in json && json[o.field] === null)) throw new HttpError(400, "Hanya data yang tidak terbaca yang boleh diisi manual.");
        const saved = await db.from("batch_documents").update({ extracted_json: { ...json, [o.field]: o.value, human_verified: [...new Set([...(json.human_verified ?? []), o.field])] } }).eq("id", o.document_id).eq("batch_id", id);
        if (saved.error) throw new Error(saved.error.message);
      }
      if (Object.keys(meta).length) must(await db.from("batches").update(meta).eq("id", id).select("id"));
      if (meta.security_alert_acknowledged === true) {
        await recordSecurityAudit({
          orgId: access.authContext?.activeMembership?.org_id,
          actorUserId: access.authContext?.user.id,
          actorRole: access.role,
          action: "INJECTION_ACKNOWLEDGED",
          targetType: "batch",
          targetId: id,
        });
      }
    }
    if (uploads.length) {
      for (const u of uploads) await saveDocument(id, u, {
        orgId: access.isSandbox ? null : access.authContext?.activeMembership?.org_id,
        userId: access.authContext?.user.id,
      });
      await startAudit(id, "BLOCKED_NEEDS_CLARIFICATION");
    } else {
      const { nextStatus } = await runRules(id);
      must(await db.from("batches").update({ status: nextStatus }).eq("id", id).eq("status", "BLOCKED_NEEDS_CLARIFICATION").select("id"));
    }
    return ok({ batch_id: id });
  });
}
