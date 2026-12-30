import "server-only";

import { createHash } from "node:crypto";
import { HttpError } from "../api/http";
import { recordSecurityAudit } from "../auth/audit-log";
import { getIpHashSalt } from "../config/env";
import { createServiceClient } from "../supabase/server";

export const SANDBOX_SESSION_HOURLY_LIMIT = 15;
export const SANDBOX_IP_HOURLY_LIMIT = 20;
export const SANDBOX_GLOBAL_HOURLY_LIMIT = 100;
const SANDBOX_WINDOW_MS = 60 * 60 * 1000;

export function hashIpForRateLimit(ipAddress: string): string {
  return createHash("sha256").update(`${getIpHashSalt()}:${ipAddress}`).digest("hex");
}

export function evaluateSandboxRateLimit(counts: {
  sessionCount: number;
  ipCount: number;
  globalCount: number;
}): { allowed: boolean; reason?: string } {
  if (counts.globalCount >= SANDBOX_GLOBAL_HOURLY_LIMIT) {
    return {
      allowed: false,
      reason: "Kapasitas sandbox publik sedang penuh. Coba lagi beberapa saat atau masuk ke akun organisasi.",
    };
  }
  if (counts.ipCount >= SANDBOX_IP_HOURLY_LIMIT) {
    return {
      allowed: false,
      reason: "Terlalu banyak percobaan sandbox dari jaringan ini dalam 1 jam terakhir.",
    };
  }
  if (counts.sessionCount >= SANDBOX_SESSION_HOURLY_LIMIT) {
    return {
      allowed: false,
      reason: "Batas percobaan sandbox per sesi (15/jam) telah tercapai. Masuk ke akun organisasi untuk kuota lebih besar.",
    };
  }
  return { allowed: true };
}

export async function enforceSandboxRateLimit(
  sessionId: string,
  ipAddress: string | null,
): Promise<void> {
  const db = createServiceClient();
  const since = new Date(Date.now() - SANDBOX_WINDOW_MS).toISOString();
  const normalizedIp = ipAddress?.trim() || null;

  const [sessionResult, ipResult, globalResult] = await Promise.all([
    db
      .from("batches")
      .select("id", { count: "exact", head: true })
      .eq("is_sandbox", true)
      .eq("sandbox_session_id", sessionId)
      .gte("created_at", since),
    normalizedIp
      ? db
          .from("security_audit_logs")
          .select("id", { count: "exact", head: true })
          .eq("action", "SANDBOX_BATCH_CREATED")
          .eq("ip_hash", hashIpForRateLimit(normalizedIp))
          .gte("created_at", since)
      : Promise.resolve({ count: 0, error: null }),
    db
      .from("batches")
      .select("id", { count: "exact", head: true })
      .eq("is_sandbox", true)
      .gte("created_at", since),
  ]);

  if (sessionResult.error) throw new Error(`Gagal memeriksa batas sesi sandbox: ${sessionResult.error.message}`);
  if (ipResult.error) throw new Error(`Gagal memeriksa batas IP sandbox: ${ipResult.error.message}`);
  if (globalResult.error) throw new Error(`Gagal memeriksa batas global sandbox: ${globalResult.error.message}`);

  const decision = evaluateSandboxRateLimit({
    sessionCount: sessionResult.count ?? 0,
    ipCount: ipResult.count ?? 0,
    globalCount: globalResult.count ?? 0,
  });

  if (!decision.allowed) {
    throw new HttpError(429, "RATE_LIMITED", decision.reason ?? "Batas percobaan sandbox telah tercapai.");
  }
}

export async function recordSandboxCreationAudit(
  sessionId: string,
  ipAddress: string | null,
  batchId: string,
): Promise<void> {
  const normalizedIp = ipAddress?.trim() || null;
  await recordSecurityAudit({
    actorRole: "sandbox_guest",
    action: "SANDBOX_BATCH_CREATED",
    targetType: "batch",
    targetId: batchId,
    ipAddress: normalizedIp,
    metadata: {
      sandbox_session_hash: hashIpForRateLimit(sessionId),
    },
  });
}
