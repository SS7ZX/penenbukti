import type { EffectiveRole, PermissionAction } from "@/types/auth";

export interface PermissionOptions {
  allowOwnerSelfApprove?: boolean;
  isSandbox?: boolean;
}

export interface PermissionResult {
  allowed: boolean;
  reasonId: string;
}

export function canPerform(
  role: EffectiveRole | null | undefined,
  action: PermissionAction,
  options: PermissionOptions = {},
): PermissionResult {
  if (!role) return { allowed: false, reasonId: "AUTH_REQUIRED" };
  if (role === "super_admin") {
    return action === "admin:platform"
      ? { allowed: true, reasonId: "PLATFORM_ADMIN" }
      : { allowed: false, reasonId: "PLATFORM_ADMIN_TENANT_DATA_BLOCKED" };
  }
  if (role === "public_buyer") {
    return action === "order:view"
      ? { allowed: true, reasonId: "ORDER_LOOKUP_TOKEN_REQUIRED" }
      : { allowed: false, reasonId: "PUBLIC_BUYER_READ_ONLY" };
  }
  if (role === "sandbox_guest") {
    const sandboxAllowed = options.isSandbox === true &&
      ["batch:create", "batch:view_raw", "batch:analyze", "batch:clarify_metadata", "batch:ack_allergen", "batch:ack_injection", "batch:approve", "batch:download_pdf"].includes(action);
    return sandboxAllowed
      ? { allowed: true, reasonId: "SANDBOX_SESSION" }
      : { allowed: false, reasonId: "SANDBOX_SCOPE_REQUIRED" };
  }

  const roleActions: Record<"org_owner" | "qa_approver" | "operator", PermissionAction[]> = {
    org_owner: [
      "batch:create", "batch:view_raw", "batch:analyze", "batch:clarify_metadata",
      "batch:download_pdf", "order:view", "order:update_fulfillment", "team:manage", "org:settings",
    ],
    qa_approver: [
      "batch:view_raw", "batch:analyze", "batch:clarify_metadata", "batch:ack_allergen",
      "batch:ack_injection", "batch:approve", "batch:download_pdf", "order:view",
    ],
    operator: [
      "batch:create", "batch:view_raw", "batch:analyze", "batch:clarify_metadata",
      "order:view", "order:update_fulfillment",
    ],
  };

  if (role === "org_owner" && action === "batch:approve" && options.allowOwnerSelfApprove) {
    return { allowed: true, reasonId: "OWNER_SELF_APPROVAL_ENABLED" };
  }
  if (role === "org_owner" && (action === "batch:ack_allergen" || action === "batch:ack_injection") && options.allowOwnerSelfApprove) {
    return { allowed: true, reasonId: "OWNER_SELF_APPROVAL_ENABLED" };
  }
  const allowed = roleActions[role].includes(action);
  if (allowed) return { allowed: true, reasonId: "ROLE_ALLOWED" };
  if (action === "batch:approve" || action === "batch:ack_allergen" || action === "batch:ack_injection") {
    return { allowed: false, reasonId: "SEGREGATION_OF_DUTIES" };
  }
  return { allowed: false, reasonId: "ROLE_FORBIDDEN" };
}