import "server-only";
import { connection } from "next/server";
import { isAuthSessionMissingError } from "@supabase/supabase-js";
import { createServiceClient } from "../supabase/server";
import { createSupabaseServerAuthClient } from "../supabase/server-auth";
import { HttpError, uuid } from "../api/http";
import { getOrCreateSandboxSessionId, readVerifiedSandboxSessionId } from "./sandbox-cookie";
import type { AuthContext, EffectiveRole, MemberSummary, OrgRole, TenantSummary } from "@/types/auth";

export { getOrCreateSandboxSessionId };

const ORG_ROLES = new Set<OrgRole>(["org_owner", "qa_approver", "operator"]);

function throwOnDatabaseError(error: { message: string } | null): void {
  if (error) throw new Error(`Kesalahan basis data: ${error.message}`);
}

function isOrgRole(value: string): value is OrgRole {
  return ORG_ROLES.has(value as OrgRole);
}

export async function getAuthContext(): Promise<AuthContext | null> {
  await connection();
  const authClient = await createSupabaseServerAuthClient();
  const { data: { user }, error: authError } = await authClient.auth.getUser();
  if (authError) {
    const message = authError.message;
    if (!isAuthSessionMissingError(authError)) {
      throw new Error(`Gagal memverifikasi sesi pengguna: ${message}`);
    }
  }
  if (!user) return null;

  const serviceClient = createServiceClient();
  const { data: profile, error: profileError } = await serviceClient
    .from("profiles")
    .select("id,email,full_name,is_platform_admin,active_org_id")
    .eq("id", user.id)
    .maybeSingle();
  throwOnDatabaseError(profileError);
  if (!profile) throw new Error("Profil pengguna terautentikasi tidak ditemukan.");

  const { data: rawMemberships, error: membershipsError } = await serviceClient
    .from("organization_members")
    .select("id,org_id,user_id,role,is_active")
    .eq("user_id", user.id)
    .eq("is_active", true);
  throwOnDatabaseError(membershipsError);

  const orgIds = [...new Set((rawMemberships ?? []).map((membership) => membership.org_id as string))];
  const organizationsById = new Map<string, TenantSummary>();
  if (orgIds.length > 0) {
    const { data: organizations, error: organizationsError } = await serviceClient
      .from("organizations")
      .select("id,slug,name,business_category,plan_tier,monthly_batch_quota,allow_owner_self_approve,status,is_demo")
      .in("id", orgIds);
    throwOnDatabaseError(organizationsError);
    for (const organization of organizations ?? []) {
      organizationsById.set(organization.id, organization as TenantSummary);
    }
  }

  const memberships: MemberSummary[] = (rawMemberships ?? []).map((membership) => {
    if (!isOrgRole(membership.role)) throw new Error("Peran keanggotaan organisasi tidak dikenal.");
    return {
      id: membership.id,
      org_id: membership.org_id,
      user_id: membership.user_id,
      role: membership.role,
      is_active: membership.is_active,
      organization: organizationsById.get(membership.org_id) ?? null,
    };
  });
  const activeMembership = memberships.find((membership) => membership.org_id === profile.active_org_id) ?? null;
  const isPlatformAdmin = profile.is_platform_admin === true;
  const role: EffectiveRole | null = isPlatformAdmin ? "super_admin" : activeMembership?.role ?? null;

  return {
    user: { id: user.id, email: user.email ?? null },
    profile: profile as AuthContext["profile"],
    isPlatformAdmin,
    memberships,
    activeMembership,
    organization: activeMembership?.organization ?? null,
    role,
  };
}

export async function requireAuth(): Promise<AuthContext> {
  const context = await getAuthContext();
  if (!context) throw new HttpError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  return context;
}

function assertActiveOrgRole(context: AuthContext, allowedRoles: OrgRole[]): AuthContext {
  if (
    context.isPlatformAdmin ||
    !context.activeMembership ||
    !context.organization ||
    context.organization.status !== "ACTIVE" ||
    !allowedRoles.includes(context.activeMembership.role)
  ) {
    throw new HttpError(403, "FORBIDDEN", "Akses ditolak untuk organisasi atau peran Anda.");
  }
  return context;
}

export async function requireOrgRole(allowedRoles: OrgRole[]): Promise<AuthContext> {
  return assertActiveOrgRole(await requireAuth(), allowedRoles);
}

export async function requirePlatformAdmin(): Promise<AuthContext> {
  const context = await requireAuth();
  if (!context.isPlatformAdmin) {
    throw new HttpError(403, "FORBIDDEN", "Akses khusus Admin Platform.");
  }
  return context;
}

export async function switchActiveOrganization(orgId: string): Promise<AuthContext> {
  const context = await requireAuth();
  const normalizedOrgId = uuid(orgId);
  if (!context.memberships.some((membership) => membership.org_id === normalizedOrgId)) {
    throw new HttpError(403, "FORBIDDEN", "Anda bukan anggota aktif organisasi tersebut.");
  }
  const { error } = await createServiceClient()
    .from("profiles")
    .update({ active_org_id: normalizedOrgId })
    .eq("id", context.user.id);
  throwOnDatabaseError(error);
  const updated = await getAuthContext();
  if (!updated) throw new HttpError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  return updated;
}

export async function getBatchCreateContext(existingContext?: AuthContext): Promise<{ context: AuthContext; orgId: string }> {
  const context = existingContext
    ? assertActiveOrgRole(existingContext, ["org_owner", "operator"])
    : await requireOrgRole(["org_owner", "operator"]);
  if (!context.organization || !context.activeMembership) {
    throw new HttpError(403, "FORBIDDEN", "Pilih organisasi aktif terlebih dahulu.");
  }
  return { context, orgId: context.activeMembership.org_id };
}

export async function enforceMonthlyBatchQuota(orgId: string): Promise<void> {
  const db = createServiceClient();
  const now = new Date();
  const wibNow = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const monthStartWib = new Date(Date.UTC(wibNow.getUTCFullYear(), wibNow.getUTCMonth(), 1));
  const monthEndWib = new Date(Date.UTC(wibNow.getUTCFullYear(), wibNow.getUTCMonth() + 1, 1));
  const start = new Date(monthStartWib.getTime() - 7 * 60 * 60 * 1000).toISOString();
  const end = new Date(monthEndWib.getTime() - 7 * 60 * 60 * 1000).toISOString();
  const [orgResult, countResult] = await Promise.all([
    db.from("organizations").select("monthly_batch_quota").eq("id", orgId).single(),
    db.from("batches").select("id", { count: "exact", head: true }).eq("org_id", orgId).eq("is_sandbox", false).gte("created_at", start).lt("created_at", end),
  ]);
  throwOnDatabaseError(orgResult.error);
  throwOnDatabaseError(countResult.error);
  if ((countResult.count ?? 0) >= orgResult.data.monthly_batch_quota) {
    throw new HttpError(429, "BATCH_QUOTA_EXCEEDED", "Kuota batch bulanan organisasi telah habis.");
  }
}

export async function getSandboxOrOrgCreateContext(): Promise<
  | { isSandbox: true; sessionId: string }
  | { isSandbox: false; context: AuthContext; orgId: string }
> {
  const context = await getAuthContext();
  if (context) {
    const allowed = await getBatchCreateContext(context);
    await enforceMonthlyBatchQuota(allowed.orgId);
    return { isSandbox: false, ...allowed };
  }
  return { isSandbox: true, sessionId: await getOrCreateSandboxSessionId() };
}

export interface BatchAccess {
  batch: Record<string, unknown>;
  authContext: AuthContext | null;
  role: EffectiveRole;
  isSandbox: boolean;
  allowOwnerSelfApprove: boolean;
}

export async function resolveBatchAccess(batchId: string): Promise<BatchAccess> {
  const { data: batch, error } = await createServiceClient()
    .from("batches")
    .select("*")
    .eq("id", batchId)
    .maybeSingle();
  throwOnDatabaseError(error);
  if (!batch) throw new HttpError(404, "NOT_FOUND", "Batch tidak ditemukan.");

  if (batch.is_sandbox === true) {
    const sessionId = await readVerifiedSandboxSessionId();
    if (!sessionId || !batch.sandbox_session_id || sessionId !== batch.sandbox_session_id) {
      throw new HttpError(404, "NOT_FOUND", "Batch tidak ditemukan.");
    }
    return {
      batch: batch as Record<string, unknown>,
      authContext: null,
      role: "sandbox_guest",
      isSandbox: true,
      allowOwnerSelfApprove: false,
    };
  }

  const context = await requireAuth();
  if (context.isPlatformAdmin) {
    throw new HttpError(403, "FORBIDDEN", "Admin platform tidak dapat mengakses dokumen mentah milik UMKM.");
  }
  if (!context.activeMembership || context.activeMembership.org_id !== batch.org_id) {
    throw new HttpError(404, "NOT_FOUND", "Batch tidak ditemukan.");
  }
  if (!context.organization || context.organization.status !== "ACTIVE") {
    throw new HttpError(403, "FORBIDDEN", "Organisasi sedang ditangguhkan.");
  }

  return {
    batch: batch as Record<string, unknown>,
    authContext: context,
    role: context.activeMembership.role,
    isSandbox: false,
    allowOwnerSelfApprove: context.organization.allow_owner_self_approve,
  };
}