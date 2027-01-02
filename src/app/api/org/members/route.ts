import { createServiceClient } from "@/lib/supabase/server";
import { handle, HttpError, jsonBody, ok } from "@/lib/api/http";
import { recordSecurityAudit } from "@/lib/auth/audit-log";
import { requireOrgRole } from "@/lib/auth/session";
import { checkExistingMemberAddition } from "@/lib/auth/member-policy";
import { z } from "zod";

interface OrganizationMemberRow {
  id: string;
  org_id: string;
  user_id: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

interface MemberProfileRow {
  id: string;
  email: string;
  full_name: string;
}

export async function GET() {
  return handle(async () => {
    const context = await requireOrgRole(["org_owner"]);
    const service = createServiceClient();
    const { data: members, error } = await service
      .from("organization_members")
      .select("id,org_id,user_id,role,is_active,created_at")
      .eq("org_id", context.activeMembership!.org_id)
      .order("created_at")
      .returns<OrganizationMemberRow[]>();
    if (error) throw new Error(error.message);
    const userIds = [...new Set((members ?? []).map((member) => member.user_id))];
    const { data: profiles, error: profileError } = userIds.length
      ? await service.from("profiles").select("id,email,full_name").in("id", userIds).returns<MemberProfileRow[]>()
      : { data: [], error: null };
    if (profileError) throw new Error(profileError.message);
    const profilesById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
    return ok((members ?? []).map((member) => ({
      ...member,
      profiles: profilesById.get(member.user_id) ?? null,
    })));
  });
}

const Body = z.strictObject({
  email: z.email(),
  full_name: z.string().trim().min(1).max(100),
  password: z.string().min(8).max(128).optional(),
  role: z.enum(["org_owner", "qa_approver", "operator"]),
});

export async function POST(request: Request) {
  return handle(async () => {
    const context = await requireOrgRole(["org_owner"]);
    const input = Body.parse(await jsonBody(request));
    const service = createServiceClient();
    const orgId = context.activeMembership!.org_id;
    let userId: string | undefined;
    for (let page = 1; ; page += 1) {
      const { data, error } = await service.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) throw new Error(`Gagal mencari akun anggota: ${error.message}`);
      const authUsers: Array<{ id: string; email?: string }> = data.users;
      userId = authUsers.find((user) => user.email?.toLowerCase() === input.email.toLowerCase())?.id;
      if (userId || authUsers.length < 1000) break;
    }

    const isExistingUser = Boolean(userId);
    if (isExistingUser && userId) {
      const { data: existingProfile, error: profileError } = await service
        .from("profiles")
        .select("id,is_platform_admin")
        .eq("id", userId)
        .maybeSingle();
      if (profileError) throw new Error(`Gagal memeriksa profil anggota: ${profileError.message}`);

      const { data: memberships, error: membershipError } = await service
        .from("organization_members")
        .select("org_id")
        .eq("user_id", userId);
      if (membershipError) throw new Error(`Gagal memeriksa keanggotaan akun: ${membershipError.message}`);

      const rows = (memberships ?? []) as Array<{ org_id: string }>;
      const check = checkExistingMemberAddition({
        isPlatformAdmin: existingProfile?.is_platform_admin === true,
        alreadyInOrg: rows.some((row) => row.org_id === orgId),
        hasMembershipInOtherOrg: rows.some((row) => row.org_id !== orgId),
      });
      if (!check.allowed) {
        throw new HttpError(check.status!, check.code!, check.message!);
      }
    } else {
      if (!input.password) throw new HttpError(400, "PASSWORD_REQUIRED", "Kata sandi awal wajib untuk anggota baru.");
      const created = await service.auth.admin.createUser({
        email: input.email,
        password: input.password,
        email_confirm: true,
      });
      if (created.error) {
        if (created.error.status === 422) throw new HttpError(409, "EMAIL_IN_USE", "Email tersebut sudah terdaftar.");
        throw new Error(`Gagal membuat akun anggota: ${created.error.message}`);
      }
      userId = created.data.user.id;
      const profile = await service.from("profiles").upsert({
        id: userId, email: input.email, full_name: input.full_name, is_platform_admin: false,
      }, { onConflict: "id" });
      if (profile.error) {
        await service.auth.admin.deleteUser(userId);
        throw new Error(`Gagal menyimpan profil anggota: ${profile.error.message}`);
      }
    }

    const member = await service.from("organization_members")
      .upsert({ org_id: orgId, user_id: userId!, role: input.role, is_active: true }, { onConflict: "org_id,user_id" })
      .select("id,org_id,user_id,role,is_active")
      .single();
    if (member.error) {
      if (!isExistingUser) {
        await service.auth.admin.deleteUser(userId!);
      }
      throw new HttpError(409, "MEMBER_ALREADY_EXISTS", `Anggota tidak dapat ditambahkan: ${member.error.message}`);
    }
    await recordSecurityAudit({
      orgId,
      actorUserId: context.user.id,
      actorRole: context.role!,
      action: "MEMBER_ADDED",
      targetType: "organization_member",
      targetId: member.data.id,
      metadata: { role: input.role },
    });
    return ok(member.data, 201);
  });
}