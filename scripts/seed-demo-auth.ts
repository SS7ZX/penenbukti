import { createClient } from "@supabase/supabase-js";

interface TenantSeed {
  slug: string;
  name: string;
  plan_tier: "FREE" | "PRO";
  monthly_batch_quota: number;
  allow_owner_self_approve: boolean;
}

interface UserSeed {
  email: string;
  fullName: string;
  role: "super_admin" | "org_owner" | "qa_approver" | "operator";
  tenantSlug: string | null;
}

const tenants: TenantSeed[] = [
  {
    slug: "kopi-nusaloka",
    name: "Kopi Nusaloka Bogor",
    plan_tier: "PRO",
    monthly_batch_quota: 50,
    allow_owner_self_approve: false,
  },
  {
    slug: "madu-lestari",
    name: "Madu Lestari Cibinong",
    plan_tier: "FREE",
    monthly_batch_quota: 5,
    allow_owner_self_approve: true,
  },
];

const users: UserSeed[] = [
  { email: "admin@panenbukti.demo", fullName: "Admin Platform Demo", role: "super_admin", tenantSlug: null },
  { email: "owner@nusaloka.demo", fullName: "Pemilik Kopi Nusaloka", role: "org_owner", tenantSlug: "kopi-nusaloka" },
  { email: "qa@nusaloka.demo", fullName: "QA Kopi Nusaloka", role: "qa_approver", tenantSlug: "kopi-nusaloka" },
  { email: "operator@nusaloka.demo", fullName: "Operator Kopi Nusaloka", role: "operator", tenantSlug: "kopi-nusaloka" },
  { email: "owner@madulestari.demo", fullName: "Pemilik Madu Lestari", role: "org_owner", tenantSlug: "madu-lestari" },
];

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} wajib diisi sebelum menjalankan seed demo.`);
  return value;
}

function assertResult<T>(result: { data: T; error: { message: string } | null }, operation: string): T {
  if (result.error) throw new Error(`${operation}: ${result.error.message}`);
  return result.data;
}

async function seed() {
  const url = requiredEnv("NEXT_PUBLIC_SUPABASE_URL");
  const serviceRoleKey = requiredEnv("SUPABASE_SERVICE_ROLE_KEY");
  const password = requiredEnv("DEMO_SEED_PASSWORD");
  if (password.length < 8) throw new Error("DEMO_SEED_PASSWORD minimal harus 8 karakter.");

  const client = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  async function findAuthUserIdByEmail(email: string): Promise<string | null> {
    for (let page = 1; ; page += 1) {
      const { data, error } = await client.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) throw new Error(`Gagal mencari pengguna demo: ${error.message}`);
      const authUsers: Array<{ id: string; email?: string }> = data.users;
      const found = authUsers.find((user) => user.email?.toLowerCase() === email.toLowerCase());
      if (found) return found.id;
      if (authUsers.length < 1000) return null;
    }
  }

  async function upsertAuthUser(user: UserSeed): Promise<string> {
    const existingId = await findAuthUserIdByEmail(user.email);
    if (existingId) {
      assertResult(
        await client.auth.admin.updateUserById(existingId, { password, email_confirm: true }),
        `Gagal memperbarui pengguna ${user.email}`,
      );
      return existingId;
    }

    const created = assertResult(
      await client.auth.admin.createUser({ email: user.email, password, email_confirm: true }),
      `Gagal membuat pengguna ${user.email}`,
    );
    return created.user.id;
  }

  const tenantIds = new Map<string, string>();
  for (const tenant of tenants) {
    const result = await client
      .from("organizations")
      .upsert({ ...tenant, business_category: "Pangan Olahan Lokal", is_demo: true, status: "ACTIVE" }, { onConflict: "slug" })
      .select("id,slug")
      .single();
    const organization = assertResult(result, `Gagal menyimpan organisasi ${tenant.slug}`);
    tenantIds.set(organization.slug, organization.id);
  }

  for (const user of users) {
    const userId = await upsertAuthUser(user);
    if (user.role === "super_admin") {
      assertResult(
        await client.from("organization_members").delete().eq("user_id", userId),
        `Gagal menghapus keanggotaan admin demo ${user.email}`,
      );
      assertResult(
        await client
          .from("profiles")
          .update({ email: user.email, full_name: user.fullName, is_platform_admin: true, active_org_id: null })
          .eq("id", userId),
        `Gagal mengatur profil admin demo ${user.email}`,
      );
      continue;
    }

    const orgId = user.tenantSlug ? tenantIds.get(user.tenantSlug) : undefined;
    if (!orgId) throw new Error(`Organisasi untuk pengguna ${user.email} tidak ditemukan.`);

    assertResult(
      await client.from("organization_members").delete().eq("user_id", userId).neq("org_id", orgId),
      `Gagal membersihkan keanggotaan lama ${user.email}`,
    );
    assertResult(
      await client
        .from("organization_members")
        .upsert({ org_id: orgId, user_id: userId, role: user.role, is_active: true }, { onConflict: "org_id,user_id" }),
      `Gagal menetapkan peran ${user.role} untuk ${user.email}`,
    );
    assertResult(
      await client
        .from("profiles")
        .update({ email: user.email, full_name: user.fullName, is_platform_admin: false, active_org_id: orgId })
        .eq("id", userId),
      `Gagal mengatur profil ${user.email}`,
    );
  }

  console.log("Pengguna demo berhasil disiapkan:");
  for (const user of users) console.log(`- ${user.email} (${user.role})`);
  console.log("Setel DEMO_MODE_ENABLED=true agar kartu masuk demo tersedia.");
}

seed().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Kesalahan tidak dikenal saat menyiapkan demo.";
  console.error(message);
  process.exitCode = 1;
});