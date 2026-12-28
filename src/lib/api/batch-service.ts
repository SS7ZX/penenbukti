import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { createServiceClient } from "../supabase/server";
import { assertTransition } from "../rules/state-machine";
import { runAudit } from "../ai/agent-orchestrator";
import type { BatchStatus } from "../../types/batch";
import { HttpError, must } from "./http";

export const DOC_TYPES = { receipt: "RAW_MATERIAL_RECEIPT", production_log: "PRODUCTION_LOG", certificate: "SUPPLIER_CERTIFICATE" } as const;
export type Slot = keyof typeof DOC_TYPES;
export interface Upload { slot: Slot; name: string; mime: string; bytes: Buffer }
export const randomCode = () => randomBytes(4).toString("hex").toUpperCase();

const SIGNATURES: Record<string, string> = { "application/pdf": "25504446", "image/jpeg": "ffd8ff", "image/png": "89504e47", "image/webp": "52494646" };

export async function readUploads(form: FormData): Promise<Upload[]> {
  const uploads: Upload[] = [];
  for (const slot of Object.keys(DOC_TYPES) as Slot[]) {
    const file = form.get(slot);
    if (!(file instanceof File) || !file.size) continue;
    if (file.size > 5 * 1024 * 1024) throw new HttpError(413, "Ukuran berkas maksimal 5 MB.");
    const bytes = Buffer.from(await file.arrayBuffer());
    if (!SIGNATURES[file.type] || !bytes.toString("hex", 0, 4).startsWith(SIGNATURES[file.type])) throw new HttpError(415, "Berkas harus PDF, JPG, PNG, atau WebP yang valid.");
    uploads.push({ slot, name: file.name.slice(0, 120), mime: file.type, bytes });
  }
  return uploads;
}

export async function saveDocument(batchId: string, u: Upload, ownership: { orgId?: string | null; userId?: string | null } = {}) {
  const db = createServiceClient();
  const type = DOC_TYPES[u.slot];
  const old = must(await db.from("batch_documents").select("revision_number").eq("batch_id", batchId).eq("doc_type", type));
  const path = `${batchId}/${randomUUID()}`;
  const stored = await db.storage.from("batch-documents").upload(path, u.bytes, { contentType: u.mime });
  if (stored.error) throw new Error(stored.error.message);
  const { error } = await db.from("batch_documents").update({ is_active: false }).eq("batch_id", batchId).eq("doc_type", type);
  if (error) throw new Error(error.message);
  const inserted = await db.from("batch_documents").insert({
    batch_id: batchId, org_id: ownership.orgId ?? null, uploaded_by: ownership.userId ?? null,
    doc_type: type, original_filename: u.name, storage_path: path, mime_type: u.mime,
    file_size_bytes: u.bytes.length, revision_number: old.length + 1,
  });
  if (inserted.error) throw new Error(inserted.error.message);
}

export async function createBatch(
  meta: Record<string, string | null>,
  uploads: Upload[],
  ownership: { orgId?: string | null; userId?: string | null; sandboxSessionId?: string | null } = {},
): Promise<string> {
  if (uploads.length !== 3) throw new HttpError(400, "Unggah tiga dokumen: nota, log produksi, dan sertifikat.");
  const db = createServiceClient();
  const isSandbox = !ownership.orgId;
  if (isSandbox && !ownership.sandboxSessionId) throw new HttpError(500, "SANDBOX_SESSION_REQUIRED", "Sesi sandbox tidak tersedia.");
  const row = must(await db.from("batches").insert({
    ...meta,
    batch_code: `BATCH-${randomCode()}`,
    org_id: ownership.orgId ?? null,
    created_by: ownership.userId ?? null,
    is_sandbox: isSandbox,
    sandbox_session_id: isSandbox ? ownership.sandboxSessionId : null,
  }).select("id").single());
  for (const u of uploads) await saveDocument(row.id, u, { orgId: ownership.orgId, userId: ownership.userId });
  return row.id;
}

/** Claims the batch atomically so two requests cannot audit it at once. */
export async function startAudit(id: string, from: BatchStatus) {
  assertTransition(from, "INGESTING");
  const claimed = must(await createServiceClient().from("batches").update({ status: "INGESTING", updated_at: new Date().toISOString() }).eq("id", id).eq("status", from).select("id"));
  if (!claimed.length) throw new HttpError(409, "Batch sedang diproses.");
  await runAudit(id);
}
