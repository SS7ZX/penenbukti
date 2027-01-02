import "server-only";
import { createServiceClient } from "../supabase/server";
import { evaluateCompliance } from "../rules/compliance-engine";
import { scanForInjection } from "../rules/injection-scanner";
import { assertTransition } from "../rules/state-machine";
import { mergeUnreadableFields } from "../rules/unreadable-fields";
import { hasEnv } from "../config/env";
import { logError } from "../utils/logger";
import { AIExtractionError, extract, type DocFile } from "./gemini-client";
import { TASKS } from "./prompts";
import * as S from "./schemas";
import { recordSecurityAudit } from "../auth/audit-log";

const SENSITIVE_META_KEY = /purchase_price|buyer_email|raw_text|api_key|secret|token|password|authorization|cookie/i;

async function awaitAllSettled<T>(promises: readonly Promise<T>[]): Promise<T[]> {
  const results = await Promise.allSettled(promises);
  const firstRejection = results.find((r): r is PromiseRejectedResult => r.status === "rejected");
  if (firstRejection) throw firstRejection.reason;
  return results.map((r) => (r as PromiseFulfilledResult<T>).value);
}

type Db = ReturnType<typeof createServiceClient>;

function sanitizeMetadata(meta?: Record<string, unknown>): Record<string, unknown> {
  if (!meta) return {};
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(meta)) {
    if (SENSITIVE_META_KEY.test(key) || value === undefined) continue;
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean" || value === null) {
      clean[key] = value;
    }
  }
  return clean;
}

function must<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export async function logger(db: Db, batchId: string) {
  const batch = must(await db.from("batches").select("org_id,created_by").eq("id", batchId).single());
  const { count } = await db.from("agent_activity_logs").select("id", { count: "exact", head: true }).eq("batch_id", batchId);
  let step = count ?? 0;
  return async function run<T>(
    tool: string,
    summary: string,
    fn: () => Promise<T>,
    metadata?: Record<string, unknown> | ((out: T) => Record<string, unknown>),
  ): Promise<T> {
    const start = Date.now();
    // Increment synchronously before awaiting fn() so parallel stage calls get unique monotonic step_order values.
    const order = ++step;
    const write = async (status: string, text: string, meta?: Record<string, unknown>) =>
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
        metadata: sanitizeMetadata(meta),
      }));
    try {
      const out = await fn();
      const resolvedMeta = typeof metadata === "function" ? metadata(out) : metadata;
      await write((out as { blocked?: boolean })?.blocked ? "BLOCKED" : "SUCCESS", summary, resolvedMeta);
      return out;
    } catch (error) {
      const errorMeta = typeof metadata === "object" && metadata !== null ? metadata : undefined;
      await write("ERROR", `${summary} gagal.`, errorMeta);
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
    const fields = mergeUnreadableFields(
      d.doc_type,
      (d.extracted_json?.unreadable_fields ?? []) as string[],
      [],
      verified,
    );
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
    if (!hasEnv("GEMINI_MODEL")) throw new Error("GEMINI_MODEL belum dikonfigurasi di environment server");
    const run = await logger(db, batchId);
    const docs = must(await db.from("batch_documents").select("*").eq("batch_id", batchId).eq("is_active", true)) ?? [];
    const downloaded = await awaitAllSettled(
      docs.map(async (d) => {
        const blob = must(await db.storage.from("batch-documents").download(d.storage_path));
        return [d.doc_type, { mimeType: d.mime_type, base64: Buffer.from(await blob!.arrayBuffer()).toString("base64") }] as const;
      }),
    );
    const files = new Map<string, DocFile>(downloaded);
    const qualityUnreadableByType = new Map<string, string[]>();
    await awaitAllSettled(
      docs.map(async (d) => {
        const q = await run(
          "evaluate_image_quality",
          `Memeriksa keterbacaan ${d.original_filename}`,
          () => extract(S.VisualQualityResultSchema, TASKS.quality, [files.get(d.doc_type)!]),
          (out) => ({ doc_type: d.doc_type, readability_status: out.readability_status }),
        );
        qualityUnreadableByType.set(d.doc_type, q.unreadable_fields ?? []);
        must(await db.from("batch_documents").update({ visual_quality_status: q.readability_status, visual_notes: q.notes_id }).eq("id", d.id));
      }),
    );
    const steps = [
      ["RAW_MATERIAL_RECEIPT", "parse_raw_material_receipt", "Membaca nota bahan baku", S.ReceiptExtractionSchema, TASKS.receipt],
      ["PRODUCTION_LOG", "parse_production_log", "Membaca log produksi", S.ProductionLogExtractionSchema, TASKS.log],
      ["SUPPLIER_CERTIFICATE", "parse_supplier_certificate", "Membaca sertifikat pemasok", S.CertificateExtractionSchema, TASKS.certificate],
    ] as const;
    for (const [type] of steps) {
      if (!files.get(type)) throw new Error(`Dokumen ${type} belum tersedia`);
    }
    await awaitAllSettled(
      steps.map(async ([type, tool, summary, schema, task]) => {
        const file = files.get(type)!;
        const verified: string[] = docs.find((d) => d.doc_type === type)?.extracted_json?.human_verified ?? [];
        if (verified.length) return; // keep QA overrides
        const data = await run(tool, summary, () => extract(schema, task, [file]), { doc_type: type });
        const qualityFields = qualityUnreadableByType.get(type) ?? [];
        const mergedUnreadable = mergeUnreadableFields(type, data.unreadable_fields ?? [], qualityFields, verified);
        const merged = { ...data, unreadable_fields: mergedUnreadable };
        must(await db.from("batch_documents").update({ extracted_json: merged }).eq("batch_id", batchId).eq("doc_type", type).eq("is_active", true));
      }),
    );
    const scan = await run(
      "scan_document_anomalies",
      "Memindai instruksi mencurigakan",
      async () => {
        const perFile = await awaitAllSettled(
          [...files.values()].map(async (file) => {
            const r = await extract(S.AnomalyScanSchema, TASKS.anomaly, [file]);
            return [...scanForInjection(r.raw_text), ...r.suspicious_snippets.map((x) => x.text)];
          }),
        );
        const found = perFile.flat();
        return { snippets: [...new Set(found)], blocked: found.length > 0 };
      },
      (out) => ({ snippet_count: out.snippets.length }),
    );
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
    const result = await run(
      "run_deterministic_rules",
      "Menjalankan 6 aturan kepatuhan",
      async () => {
        const r = await runRules(batchId);
        return { ...r, blocked: !r.canApprove };
      },
      (out) => ({
        rules_passed: out.findings.filter((f) => f.status === "PASS").length,
        rules_total: out.findings.length,
      }),
    );
    assertTransition("INGESTING", result.nextStatus);
    await update({ status: result.nextStatus, error_message: null });
    return result;
  } catch (error) {
    logError("audit", error);
    const message = !hasEnv("GEMINI_API_KEY")
      ? "GEMINI_API_KEY belum dikonfigurasi di environment server"
      : !hasEnv("GEMINI_MODEL")
        ? "GEMINI_MODEL belum dikonfigurasi di environment server"
        : error instanceof AIExtractionError
          ? error.message
          : "Audit gagal diproses. Silakan coba lagi.";
    await update({ status: "FAILED_SYSTEM", error_message: message });
    return null;
  }
}
