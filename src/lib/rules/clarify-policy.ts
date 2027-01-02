import type { EffectiveRole } from "../../types/auth";
import { canPerform } from "../auth/permissions";

export interface ClarifyPermissionInput {
  role: EffectiveRole;
  allowOwnerSelfApprove: boolean;
  isSandbox: boolean;
  currentDeclaredAllergens: string[];
  currentSecurityAck: boolean;
  nextDeclaredAllergens?: string[];
  nextSecurityAck?: boolean;
}

export interface ClarifyPermissionResult {
  allowed: boolean;
  code?: "FORBIDDEN";
  message?: string;
  shouldUpdateAllergens: boolean;
  shouldAckInjection: boolean;
}

const normalizeAllergens = (items: string[]) => [...new Set(items)].sort();

function sameAllergenSet(a: string[], b: string[]): boolean {
  const left = normalizeAllergens(a);
  const right = normalizeAllergens(b);
  return left.length === right.length && left.every((item, idx) => item === right[idx]);
}

export function checkClarifyPermissions(input: ClarifyPermissionInput): ClarifyPermissionResult {
  const allergensChanged =
    input.nextDeclaredAllergens !== undefined &&
    !sameAllergenSet(input.currentDeclaredAllergens, input.nextDeclaredAllergens);
  const ackRequested = input.nextSecurityAck === true && input.currentSecurityAck === false;

  const opts = {
    allowOwnerSelfApprove: input.allowOwnerSelfApprove,
    isSandbox: input.isSandbox,
  };

  if (allergensChanged && !canPerform(input.role, "batch:ack_allergen", opts).allowed) {
    return {
      allowed: false,
      code: "FORBIDDEN",
      message: "Hanya QA Approver yang dapat mengonfirmasi alergen.",
      shouldUpdateAllergens: false,
      shouldAckInjection: false,
    };
  }

  if (ackRequested && !canPerform(input.role, "batch:ack_injection", opts).allowed) {
    return {
      allowed: false,
      code: "FORBIDDEN",
      message: "Hanya QA Approver yang dapat mengakui peringatan keamanan.",
      shouldUpdateAllergens: false,
      shouldAckInjection: false,
    };
  }

  return {
    allowed: true,
    shouldUpdateAllergens: allergensChanged,
    shouldAckInjection: ackRequested,
  };
}
