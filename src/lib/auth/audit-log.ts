import "server-only";

import { createHash } from "node:crypto";
import { createServiceClient } from "../supabase/server";
import { getIpHashSalt } from "../config/env";
import type { EffectiveRole } from "@/types/auth";

type AuditActorRole = EffectiveRole | "system";

export interface SecurityAuditInput {
  orgId?: string | null;
  actorUserId?: string | null;
  actorRole: AuditActorRole;
  action: string;
  targetType: string;
  targetId?: string | null;
  ipAddress?: string | null;
  metadata?: Record<string, unknown>;
}

const SENSITIVE_KEY = /(price|cost|password|token|secret|key)/i;

function sanitizeValue(value: unknown): unknown {
  if (value === null || typeof value === "string" || typeof value === "boolean" || typeof value === "number") {
    return value;
  }
  if (Array.isArray(value)) return value.map(sanitizeValue).filter((entry) => entry !== undefined);
  if (typeof value !== "object") return undefined;
  const sanitized: Record<string, unknown> = {};
  for (const [key, nestedValue] of Object.entries(value)) {
    if (SENSITIVE_KEY.test(key)) continue;
    const result = sanitizeValue(nestedValue);
    if (result !== undefined) sanitized[key] = result;
  }
  return sanitized;
}

function hashIp(ipAddress: string | null | undefined): string | null {
  if (!ipAddress) return null;
  return createHash("sha256").update(`${getIpHashSalt()}:${ipAddress}`).digest("hex");
}

export async function recordSecurityAudit(event: SecurityAuditInput): Promise<void> {
  const metadata = sanitizeValue(event.metadata ?? {});
  if (!metadata || Array.isArray(metadata) || typeof metadata !== "object") {
    throw new Error("Metadata audit harus berupa objek.");
  }

  const { error } = await createServiceClient().from("security_audit_logs").insert({
    org_id: event.orgId ?? null,
    actor_user_id: event.actorUserId ?? null,
    actor_role: event.actorRole === "public_buyer" ? "system" : event.actorRole,
    action: event.action,
    target_type: event.targetType,
    target_id: event.targetId ?? null,
    ip_hash: hashIp(event.ipAddress),
    metadata_sanitized: metadata,
  });
  if (error) throw new Error(`Gagal mencatat audit keamanan: ${error.message}`);
}