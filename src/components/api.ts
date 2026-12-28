import type { Finding, BatchStatus } from "@/types/batch";

/** Response contract the API routes must follow. */
export interface Detail {
  batch: { id: string; batch_code: string; product_name: string; status: BatchStatus; scenario_key: string | null; buyer_email: string | null; storage_instructions: string | null; declared_allergens: string[]; injection_detected: boolean; security_alert_acknowledged: boolean; quarantined_snippets: string[]; error_message: string | null };
  documents: { id: string; doc_type: string; extracted_json: Record<string, unknown> | null }[];
  logs: { id: string; tool_name: string; status: string; duration_ms: number; summary: string; anomaly_flag: boolean }[];
  findings: Finding[];
  passport: { public_code: string; email_delivery_status: string } | null;
}

export async function api<T>(url: string, body?: object | FormData): Promise<T> {
  const form = body instanceof FormData;
  const res = await fetch(url, body ? { method: "POST", body: form ? body : JSON.stringify(body), headers: form ? undefined : { "Content-Type": "application/json" } } : { cache: "no-store" });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok) throw new Error(json?.error?.message ?? "Server belum dapat memproses permintaan. Coba lagi.");
  return json.data as T;
}
