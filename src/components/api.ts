import type { Finding, BatchStatus } from "@/types/batch";
import { buildRequestInit, type HttpMethod } from "@/lib/api/request-options";

/** Response contract the API routes must follow. */
export interface Detail {
  batch: { id: string; batch_code: string; product_name: string; status: BatchStatus; scenario_key: string | null; buyer_email: string | null; storage_instructions: string | null; declared_allergens: string[]; injection_detected: boolean; security_alert_acknowledged: boolean; quarantined_snippets: string[]; error_message: string | null };
  documents: { id: string; doc_type: string; original_filename?: string; visual_quality_status?: string; extracted_json: Record<string, unknown> | null; revision_number?: number }[];
  logs: { id: string; tool_name: string; status: string; duration_ms: number; summary: string; anomaly_flag: boolean; metadata?: Record<string, unknown> }[];
  findings: Finding[];
  passport: { public_code: string; email_delivery_status: string } | null;
  actor?: { role: string; is_sandbox: boolean };
  allowed_actions?: Record<string, { allowed: boolean; reasonId: string }>;
}

export async function api<T>(url: string, body?: object | FormData, method?: HttpMethod): Promise<T> {
  const res = await fetch(url, buildRequestInit(body, method));
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok) throw new Error(json?.error?.message ?? "Server belum dapat memproses permintaan. Coba lagi.");
  return json.data as T;
}
