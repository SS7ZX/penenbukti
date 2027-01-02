import "server-only";

export type GeminiHealthStatus =
  | "ok"
  | "not_configured"
  | "invalid_key"
  | "access_denied"
  | "model_not_found"
  | "model_not_supported"
  | "quota_exceeded"
  | "timeout"
  | "network_error"
  | "service_unavailable"
  | "error";

export interface GeminiHealth {
  configured: boolean;
  status: GeminiHealthStatus;
  model: string | null;
}

const DEFAULT_TIMEOUT_MS = 5_000;
const CACHE_TTL_MS = 30_000;
const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1";

let cachedHealth: { key: string; expiresAt: number; value: GeminiHealth } | null = null;

function isTimeoutError(error: unknown): boolean {
  const e = error as { name?: string; code?: string } | null;
  return e?.name === "TimeoutError" || e?.name === "AbortError" || e?.code === "ABORT_ERR";
}

function modelResource(model: string): string {
  if (model.startsWith("models/") || model.startsWith("tunedModels/")) return model;
  return `models/${model}`;
}

async function fetchGeminiHealth(
  apiKey: string,
  model: string,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<GeminiHealth> {
  const result = (status: GeminiHealthStatus): GeminiHealth => ({ configured: true, status, model });
  const url = `${GEMINI_API_BASE}/${modelResource(model).split("/").map(encodeURIComponent).join("/")}`;
  try {
    const res = await fetchImpl(url, {
      method: "GET",
      headers: { "x-goog-api-key": apiKey, Accept: "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    if (res.ok) {
      const body = (await res.json().catch(() => null)) as { supportedGenerationMethods?: unknown } | null;
      const methods = body?.supportedGenerationMethods;
      if (Array.isArray(methods) && !methods.includes("generateContent")) return result("model_not_supported");
      return result("ok");
    }
    const errorBody = await res.text().catch(() => "");
    if (res.status === 400 && /API_KEY_INVALID|API key not valid/i.test(errorBody)) return result("invalid_key");
    if (res.status === 401) return result("invalid_key");
    if (res.status === 403) return result("access_denied");
    if (res.status === 404) return result("model_not_found");
    if (res.status === 429) return result("quota_exceeded");
    if (res.status >= 500) return result("service_unavailable");
    return result("error");
  } catch (error) {
    return result(isTimeoutError(error) ? "timeout" : "network_error");
  }
}

/**
 * Checks the configured API key and model with a free metadata GET (no generation quota).
 * Never returns the API key or raw provider error bodies. Default checks are cached briefly
 * so the unauthenticated health endpoint cannot amplify upstream requests.
 */
export async function checkGeminiHealth(options: { timeoutMs?: number; fetchImpl?: typeof fetch } = {}): Promise<GeminiHealth> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim();
  if (!apiKey || !model) return { configured: false, status: "not_configured", model: model || null };

  const fetchImpl = options.fetchImpl ?? fetch;
  const useCache = options.fetchImpl === undefined && options.timeoutMs === undefined;
  const cacheKey = `${apiKey}\n${model}`;
  if (useCache && cachedHealth && cachedHealth.key === cacheKey && cachedHealth.expiresAt > Date.now()) {
    return cachedHealth.value;
  }
  const value = await fetchGeminiHealth(apiKey, model, fetchImpl, options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  if (useCache) cachedHealth = { key: cacheKey, expiresAt: Date.now() + CACHE_TTL_MS, value };
  return value;
}
