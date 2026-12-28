import { redirect } from "next/navigation";
import { TeamMembersTable } from "@/components/team/TeamMembersTable";
import { getAuthContext } from "@/lib/auth/session";

export default async function TeamPage() {
  const context = await getAuthContext();
  if (!context) redirect("/login");
  if (context.isPlatformAdmin) redirect("/admin");
  if (context.activeMembership?.role !== "org_owner") redirect("/dashboard");

  return (
    <div className="space-y-5">
      <header>
        <p className="text-sm font-semibold text-emerald-800">{context.organization?.name}</p>
        <h1 className="mt-1 text-3xl font-extrabold text-brand">Kelola tim</h1>
      </header>
      <TeamMembersTable canManage />
    </div>
  );
}