import "server-only";
import { createServiceClient } from "../supabase/server";
import { evaluateCompliance } from "../rules/compliance-engine";
import { scanForInjection } from "../rules/injection-scanner";
import { assertTransition } from "../rules/state-machine";
import { hasEnv } from "../config/env";
import { logError } from "../utils/logger";
import { extract, type DocFile } from "./gemini-client";
import { TASKS } from "./prompts";
import * as S from "./schemas";
import { recordSecurityAudit } from "../auth/audit-log";

const REQUIRED = ["supplier_name", "material_name", "lot_code", "purchase_date", "product_name", "batch_lot_ref", "production_date", "expiry_date", "certificate_number", "valid_until"];

type Db = ReturnType<typeof createServiceClient>;

function must<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export async function logger(db: Db, batchId: string) {
  const batch = must(await db.from("batches").select("org_id,created_by").eq("id", batchId).single());
  const { count } = await db.from("agent_activity_logs").select("id", { count: "exact", head: true }).eq("batch_id", batchId);
  let step = count ?? 0;
  return async function run<T>(tool: string, summary: string, fn: () => Promise<T>): Promise<T> {
    const start = Date.now();
    const order = ++step;
    const write = async (status: string, text: string) =>
      must(await db.from("agent_activity_logs").insert({
        batch_id: batchId,
        org_id: batch.org_id,
        actor_user_id: batch.created_by,
        tool_name: tool,
        step_order: order,
        status,
        summary: text,
        duration_ms: Date.now() - start,
        anomaly_flag: status === "BLOCKED",
      }));
    try {
      const out = await fn();
      await write((out as { blocked?: boolean })?.blocked ? "BLOCKED" : "SUCCESS", summary);
      return out;
    } catch (error) {
      await write("ERROR", `${summary} gagal.`);
      throw error;
    }
  };
}

/** Zone 2 only: evaluates stored extractions, saves findings, and returns the next status. */
export async function runRules(batchId: string) {
  const db = createServiceClient();
  const batch = must(await db.from("batches").select("*").eq("id", batchId).single());
  const docs = must(await db.from("batch_documents").select("*").eq("batch_id", batchId).eq("is_active", true)) ?? [];
  const get = (type: string) => docs.find((d) => d.doc_type === type)?.extracted_json ?? {};
  const unreadableFields = docs.flatMap((d) => {
    const verified: string[] = d.extracted_json?.human_verified ?? [];
    const fields = ((d.extracted_json?.unreadable_fields ?? []) as string[]).filter((f) => !verified.includes(f) && REQUIRED.includes(f));
    return d.visual_quality_status === "UNREADABLE_BLUR" && !fields.length && !verified.length ? [`${d.doc_type} (buram)`] : fields;
  });
  const result = evaluateCompliance({
    receipt: { detected_allergens: [], ...get("RAW_MATERIAL_RECEIPT") },
    productionLog: { declared_label_allergens: [], ...get("PRODUCTION_LOG") },
    certificate: get("SUPPLIER_CERTIFICATE"),
    batch, unreadableFields,
  });
  must(await db.from("compliance_findings").delete().eq("batch_id", batchId));
  must(await db.from("compliance_findings").insert(result.findings.map((f) => ({ ...f, batch_id: batchId, org_id: batch.org_id }))));
  return { ...result, nextStatus: result.canApprove ? ("READY_FOR_APPROVAL" as const) : ("BLOCKED_NEEDS_CLARIFICATION" as const) };
}

/** Runs the full pipeline. The caller must already have moved the batch to INGESTING. */
export async function runAudit(batchId: string) {
  const db = createServiceClient();
  const batchContext = must(await db.from("batches").select("org_id").eq("id", batchId).single());
  const update = async (values: Record<string, unknown>) =>
    must(await db.from("batches").update({ ...values, updated_at: new Date().toISOString() }).eq("id", batchId));
  try {
    if (!hasEnv("GEMINI_API_KEY")) throw new Error("GEMINI_API_KEY belum dikonfigurasi di environment server");
    const run = await logger(db, batchId);
    const docs = must(await db.from("batch_documents").select("*").eq("batch_id", batchId).eq("is_active", true)) ?? [];
    const files = new Map<string, DocFile>();
    for (const d of docs) {
      const blob = must(await db.storage.from("batch-documents").download(d.storage_path));
      files.set(d.doc_type, { mimeType: d.mime_type, base64: Buffer.from(await blob!.arrayBuffer()).toString("base64") });
    }
    for (const d of docs) {
      const q = await run("evaluate_image_quality", `Memeriksa keterbacaan ${d.original_filename}`, () => extract(S.VisualQualityResultSchema, TASKS.quality, [files.get(d.doc_type)!]));
      must(await db.from("batch_documents").update({ visual_quality_status: q.readability_status, visual_notes: q.notes_id }).eq("id", d.id));
    }
    const steps = [
      ["RAW_MATERIAL_RECEIPT", "parse_raw_material_receipt", "Membaca nota bahan baku", S.ReceiptExtractionSchema, TASKS.receipt],
      ["PRODUCTION_LOG", "parse_production_log", "Membaca log produksi", S.ProductionLogExtractionSchema, TASKS.log],
      ["SUPPLIER_CERTIFICATE", "parse_supplier_certificate", "Membaca sertifikat pemasok", S.CertificateExtractionSchema, TASKS.certificate],
    ] as const;
    for (const [type, tool, summary, schema, task] of steps) {
      const file = files.get(type);
      if (!file) throw new Error(`Dokumen ${type} belum tersedia`);
      if (docs.find((d) => d.doc_type === type)?.extracted_json?.human_verified?.length) continue; // keep QA overrides
      const data = await run(tool, summary, () => extract(schema, task, [file]));
      must(await db.from("batch_documents").update({ extracted_json: data }).eq("batch_id", batchId).eq("doc_type", type).eq("is_active", true));
    }
    const scan = await run("scan_document_anomalies", "Memindai instruksi mencurigakan", async () => {
      const found: string[] = [];
      for (const file of files.values()) {
        const r = await extract(S.AnomalyScanSchema, TASKS.anomaly, [file]);
        found.push(...scanForInjection(r.raw_text), ...r.suspicious_snippets.map((x) => x.text));
      }
      return { snippets: [...new Set(found)], blocked: found.length > 0 };
    });
    const known: string[] = must(await db.from("batches").select("quarantined_snippets").eq("id", batchId).single())?.quarantined_snippets ?? [];
    const fresh = scan.snippets.filter((x) => !known.includes(x));
    if (fresh.length) {
      await update({ injection_detected: true, quarantined_snippets: [...known, ...fresh], security_alert_acknowledged: false });
      await recordSecurityAudit({
        orgId: batchContext.org_id,
        actorRole: "system",
        action: "PROMPT_INJECTION_QUARANTINED",
        targetType: "batch",
        targetId: batchId,
        metadata: { snippet_count: fresh.length },
      });
    }
    const result = await run("run_deterministic_rules", "Menjalankan 6 aturan kepatuhan", async () => {
      const r = await runRules(batchId);
      return { ...r, blocked: !r.canApprove };
    });
    assertTransition("INGESTING", result.nextStatus);
    await update({ status: result.nextStatus, error_message: null });
    return result;
  } catch (error) {
    logError("audit", error);
    const message = !hasEnv("GEMINI_API_KEY") ? "GEMINI_API_KEY belum dikonfigurasi di environment server" : "Audit gagal diproses. Silakan coba lagi.";
    await update({ status: "FAILED_SYSTEM", error_message: message });
    return null;
  }
}
