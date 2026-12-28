import { createHash } from "node:crypto";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { createSupabaseServerAuthClient } from "@/lib/supabase/server-auth";
import { handle, HttpError, jsonBody, ok } from "@/lib/api/http";
import { requestIp } from "@/lib/auth/api";
import { recordSecurityAudit } from "@/lib/auth/audit-log";
import { getIpHashSalt } from "@/lib/config/env";

const Body = z.object({
  full_name: z.string().trim().min(1).max(100),
  email: z.email(),
  password: z.string().min(8).max(128),
  org_name: z.string().trim().min(2).max(120),
  business_category: z.string().trim().min(2).max(100).optional(),
}).strip();

function slugify(name: string): string {
  return name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "organisasi";
}

export async function POST(request: Request) {
  return handle(async () => {
    const input = Body.parse(await jsonBody(request));
    const service = createServiceClient();
    const created = await service.auth.admin.createUser({
      email: input.email,
      password: input.password,
      email_confirm: true,
    });
    if (created.error) {
      if (created.error.status === 422 || /already registered|already exists/i.test(created.error.message)) {
        throw new HttpError(409, "EMAIL_IN_USE", "Email tersebut sudah terdaftar.");
      }
      throw new Error(`Gagal membuat akun: ${created.error.message}`);
    }

    const userId = created.data.user.id;
    let orgId: string | null = null;
    try {
      const profile = await service.from("profiles").upsert({
        id: userId, email: input.email, full_name: input.full_name, is_platform_admin: false,
      }, { onConflict: "id" });
      if (profile.error) throw new Error(`Gagal membuat profil: ${profile.error.message}`);

      const organization = await service.from("organizations").insert({
        slug: `${slugify(input.org_name)}-${userId.slice(0, 8)}`,
        name: input.org_name,
        business_category: input.business_category ?? "Pangan Olahan Lokal",
      }).select("id").single();
      if (organization.error) throw new Error(`Gagal membuat organisasi: ${organization.error.message}`);
      orgId = organization.data.id;

      const membership = await service.from("organization_members").insert({
        org_id: orgId, user_id: userId, role: "org_owner", is_active: true,
      });
      if (membership.error) throw new Error(`Gagal membuat keanggotaan: ${membership.error.message}`);
      const activeOrg = await service.from("profiles").update({ active_org_id: orgId }).eq("id", userId);
      if (activeOrg.error) throw new Error(`Gagal memilih organisasi: ${activeOrg.error.message}`);
    } catch (error) {
      if (orgId) {
        const rollbackOrg = await service.from("organizations").delete().eq("id", orgId);
        if (rollbackOrg.error) throw new Error(`Registrasi gagal dan organisasi kompensasi gagal dihapus: ${rollbackOrg.error.message}`);
      }
      const rollbackUser = await service.auth.admin.deleteUser(userId);
      if (rollbackUser.error) throw new Error(`Registrasi gagal dan akun kompensasi gagal dihapus: ${rollbackUser.error.message}`);
      throw error;
    }

    await recordSecurityAudit({
      orgId, actorUserId: userId, actorRole: "org_owner", action: "AUTH_REGISTER",
      targetType: "organization", targetId: orgId, ipAddress: requestIp(request),
      metadata: { email_hash: createHash("sha256").update(`${getIpHashSalt()}:${input.email}`).digest("hex") },
    });

    const auth = await createSupabaseServerAuthClient();
    const signIn = await auth.auth.signInWithPassword({ email: input.email, password: input.password });
    if (signIn.error) throw new Error(`Akun dibuat tetapi sesi masuk gagal dibuat: ${signIn.error.message}`);
    return ok({ redirect_to: "/dashboard" }, 201);
  });
}