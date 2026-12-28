export type OrgRole = "org_owner" | "qa_approver" | "operator";
export type EffectiveRole = OrgRole | "super_admin" | "sandbox_guest" | "public_buyer";

export type PermissionAction =
  | "batch:create"
  | "batch:view_raw"
  | "batch:analyze"
  | "batch:clarify_metadata"
  | "batch:ack_allergen"
  | "batch:ack_injection"
  | "batch:approve"
  | "batch:download_pdf"
  | "order:view"
  | "order:update_fulfillment"
  | "team:manage"
  | "org:settings"
  | "admin:platform";

export interface TenantSummary {
  id: string;
  slug: string;
  name: string;
  business_category: string;
  plan_tier: "FREE" | "PRO" | "COOPERATIVE";
  monthly_batch_quota: number;
  allow_owner_self_approve: boolean;
  status: "ACTIVE" | "SUSPENDED";
  is_demo: boolean;
}

export interface MemberSummary {
  id: string;
  org_id: string;
  user_id: string;
  role: OrgRole;
  is_active: boolean;
  organization: TenantSummary | null;
}

export interface ProfileSummary {
  id: string;
  email: string;
  full_name: string;
  is_platform_admin: boolean;
  active_org_id: string | null;
}

export interface AuthContext {
  user: { id: string; email: string | null };
  profile: ProfileSummary;
  isPlatformAdmin: boolean;
  memberships: MemberSummary[];
  activeMembership: MemberSummary | null;
  organization: TenantSummary | null;
  role: EffectiveRole | null;
}

export interface SecurityAuditEvent {
  id: string;
  org_id: string | null;
  actor_user_id: string | null;
  actor_role: "super_admin" | OrgRole | "sandbox_guest" | "system";
  action: string;
  target_type: string;
  target_id: string | null;
  ip_hash: string | null;
  metadata_sanitized: Record<string, unknown>;
  created_at: string;
}