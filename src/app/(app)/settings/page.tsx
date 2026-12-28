import { redirect } from "next/navigation";
import { OrgSettingsForm } from "@/components/team/OrgSettingsForm";
import { getAuthContext } from "@/lib/auth/session";

export default async function SettingsPage() {
  const context = await getAuthContext();
  if (!context) redirect("/login");
  if (context.isPlatformAdmin) redirect("/admin");
  if (!context.organization || !context.activeMembership) redirect("/dashboard");

  return (
    <div className="space-y-5">
      <header>
        <p className="text-sm font-semibold text-emerald-800">Organisasi</p>
        <h1 className="mt-1 text-3xl font-extrabold text-brand">Pengaturan</h1>
      </header>
      <OrgSettingsForm initialSettings={context.organization} canEdit={context.activeMembership.role === "org_owner"} />
    </div>
  );
}