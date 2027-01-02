export interface ExistingUserCheckInput {
  isPlatformAdmin: boolean;
  alreadyInOrg: boolean;
  hasMembershipInOtherOrg: boolean;
}

export interface ExistingUserCheckResult {
  allowed: boolean;
  status?: 403 | 409;
  code?: string;
  message?: string;
}

export function checkExistingMemberAddition(input: ExistingUserCheckInput): ExistingUserCheckResult {
  if (input.isPlatformAdmin) {
    return {
      allowed: false,
      status: 403,
      code: "PLATFORM_ADMIN_PROTECTED",
      message: "Akun admin platform tidak dapat ditambahkan sebagai anggota organisasi.",
    };
  }

  if (input.hasMembershipInOtherOrg) {
    return {
      allowed: false,
      status: 409,
      code: "USER_BELONGS_TO_OTHER_ORG",
      message: "Akun tersebut sudah terdaftar pada organisasi lain.",
    };
  }

  return { allowed: true };
}
