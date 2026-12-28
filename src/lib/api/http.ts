import "server-only";
import { z } from "zod";
import { StateTransitionError } from "../rules/state-machine";
import { logError } from "../utils/logger";

export class HttpError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, message: string);
  constructor(status: number, code: string, message: string);
  constructor(status: number, codeOrMessage: string, message?: string) {
    super(message ?? codeOrMessage);
    this.status = status;
    this.code = message ? codeOrMessage : `HTTP_${status}`;
  }
}
export const ok = (data: unknown, status = 200) => Response.json({ ok: true, data }, { status });
export const fail = (status: number, message: string, code = `HTTP_${status}`) => Response.json({ ok: false, error: { code, message } }, { status });

export async function handle(fn: () => Promise<Response>) {
  try { return await fn(); } catch (e) {
    if (e instanceof HttpError) return fail(e.status, e.message, e.code);
    if (e instanceof StateTransitionError) return fail(409, e.message);
    if (e instanceof z.ZodError || e instanceof SyntaxError) return fail(400, "Data yang dikirim tidak valid.");
    logError("api", e);
    return fail(500, "Terjadi kesalahan server. Periksa konfigurasi lalu coba lagi.");
  }
}
export async function jsonBody(req: Request): Promise<unknown> {
  if (!req.headers.get("content-type")?.includes("application/json")) throw new HttpError(415, "Content-Type harus application/json.");
  return req.json();
}
export function must<T>(res: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (res.error) throw new Error(res.error.message);
  if (res.data === null) throw new HttpError(404, "Data tidak ditemukan.");
  return res.data as NonNullable<T>;
}
export const uuid = (v: string) => { if (!z.uuid().safeParse(v).success) throw new HttpError(404, "Data tidak ditemukan."); return v; };
