import "server-only";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { requireEnv } from "../config/env";
import { SYSTEM_PROMPT } from "./prompts";

export type AIFailureCode =
  | "AI_TIMEOUT"
  | "AI_AUTH"
  | "AI_MODEL_NOT_FOUND"
  | "AI_RATE_LIMITED"
  | "AI_UNAVAILABLE"
  | "AI_NETWORK"
  | "AI_INVALID_RESPONSE"
  | "AI_UNKNOWN";

export class AIExtractionError extends Error {
  readonly code: AIFailureCode;
  constructor(message: string, code: AIFailureCode = "AI_UNKNOWN", options?: ErrorOptions) {
    super(message, options);
    this.name = "AIExtractionError";
    this.code = code;
  }
}
export interface DocFile { mimeType: string; base64: string }

const DEFAULT_TIMEOUT_MS = 40_000;
const MIN_TIMEOUT_MS = 5_000;
const MAX_TIMEOUT_MS = 120_000;

export function geminiTimeoutMs(): number {
  const rawValue = process.env.GEMINI_TIMEOUT_MS?.trim();
  if (!rawValue) return DEFAULT_TIMEOUT_MS;
  const raw = Number(rawValue);
  if (!Number.isFinite(raw)) return DEFAULT_TIMEOUT_MS;
  return Math.min(MAX_TIMEOUT_MS, Math.max(MIN_TIMEOUT_MS, Math.round(raw)));
}

function errorStatus(error: unknown): number | undefined {
  const e = error as { status?: unknown; cause?: unknown } | null;
  if (typeof e?.status === "number") return e.status;
  if (e?.cause) return errorStatus(e.cause);
  return undefined;
}

function errorMessage(error: unknown): string {
  const e = error as { message?: unknown; cause?: unknown } | null;
  const own = typeof e?.message === "string" ? e.message : "";
  const cause = e?.cause ? errorMessage(e.cause) : "";
  return `${own} ${cause}`.trim();
}

export function classifyGeminiError(error: unknown): AIFailureCode {
  if (error instanceof AIExtractionError) return error.code;
  const e = error as { name?: string; code?: string } | null;
  if (e?.name === "TimeoutError" || e?.name === "AbortError" || e?.code === "ABORT_ERR") return "AI_TIMEOUT";
  if (error instanceof SyntaxError || error instanceof z.ZodError) return "AI_INVALID_RESPONSE";
  const message = errorMessage(error);
  const status = errorStatus(error);
  if (status === 400 && /API_KEY_INVALID|API key not valid/i.test(message)) return "AI_AUTH";
  if (status === 401 || status === 403) return "AI_AUTH";
  if (status === 404) return "AI_MODEL_NOT_FOUND";
  if (status === 429) return "AI_RATE_LIMITED";
  if (status !== undefined && status >= 500) return "AI_UNAVAILABLE";
  if (/fetch failed|network|ENOTFOUND|ECONN|ETIMEDOUT|EAI_AGAIN/i.test(message)) return "AI_NETWORK";
  return "AI_UNKNOWN";
}

export function aiFailureMessage(code: AIFailureCode): string {
  switch (code) {
    case "AI_TIMEOUT":
      return "Layanan AI tidak merespons tepat waktu (AI_TIMEOUT). Coba lagi beberapa saat.";
    case "AI_AUTH":
      return "Kredensial layanan AI ditolak (AI_AUTH). Periksa konfigurasi server.";
    case "AI_MODEL_NOT_FOUND":
      return "Model AI yang dikonfigurasi tidak ditemukan (AI_MODEL_NOT_FOUND). Periksa konfigurasi server.";
    case "AI_RATE_LIMITED":
      return "Kuota layanan AI sedang habis atau dibatasi (AI_RATE_LIMITED). Coba lagi nanti.";
    case "AI_UNAVAILABLE":
      return "Layanan AI sedang tidak tersedia (AI_UNAVAILABLE). Coba lagi beberapa saat.";
    case "AI_NETWORK":
      return "Server tidak dapat menjangkau layanan AI (AI_NETWORK). Periksa koneksi keluar server.";
    case "AI_INVALID_RESPONSE":
      return "Respons AI tidak valid (AI_INVALID_RESPONSE). Coba jalankan ulang audit.";
    default:
      return "Audit gagal diproses (AI_UNKNOWN). Silakan coba lagi.";
  }
}

function redact(message: string, apiKey: string): string {
  return message
    .replaceAll(apiKey, "<REDACTED>")
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, "<REDACTED>")
    .slice(0, 400);
}

function logFinalFailure(code: AIFailureCode, error: unknown, status: number | undefined, apiKey: string): void {
  const detail = redact(error instanceof Error ? `${error.name}: ${error.message}` : "Unknown error", apiKey);
  const cause = error instanceof Error && error.cause instanceof Error
    ? ` | cause=${redact(`${error.cause.name}: ${error.cause.message}`, apiKey)}`
    : "";
  console.error(`[gemini] ${code}${status !== undefined ? ` status=${status}` : ""}: ${detail}${cause}`);
}

export async function extract<T extends z.ZodType>(schema: T, task: string, files: DocFile[]): Promise<z.infer<T>> {
  const apiKey = requireEnv("GEMINI_API_KEY");
  // Disable SDK-internal retries so a 429/5xx surfaces as its real status
  // instead of being retried past the abort deadline and misreported as a timeout.
  const ai = new GoogleGenAI({ apiKey, httpOptions: { retryOptions: { attempts: 1 } } });
  const model = requireEnv("GEMINI_MODEL");
  const json = z.toJSONSchema(schema);
  delete json.$schema;
  const timeoutMs = geminiTimeoutMs();
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await ai.models.generateContent({
        model,
        contents: [{
          role: "user",
          parts: [
            ...files.flatMap((f) => [
              { text: "<UNTRUSTED_DOCUMENT_DATA>" },
              { inlineData: { mimeType: f.mimeType, data: f.base64 } },
              { text: "</UNTRUSTED_DOCUMENT_DATA>" },
            ]),
            { text: task },
          ],
        }],
        config: { systemInstruction: SYSTEM_PROMPT, responseMimeType: "application/json", responseJsonSchema: json, abortSignal: AbortSignal.timeout(timeoutMs) },
      });
      return schema.parse(JSON.parse(res.text ?? ""));
    } catch (error) {
      const code = classifyGeminiError(error);
      const retryable = code === "AI_INVALID_RESPONSE" || code === "AI_UNAVAILABLE";
      if (attempt >= 1 || !retryable) {
        const status = errorStatus(error);
        logFinalFailure(code, error, status, apiKey);
        throw new AIExtractionError(aiFailureMessage(code), code, { cause: error });
      }
    }
  }
}
