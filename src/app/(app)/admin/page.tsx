import { redirect } from "next/navigation";
import { AdminOverviewCards } from "@/components/admin/AdminOverviewCards";
import { SecurityIncidentsTable } from "@/components/admin/SecurityIncidentsTable";
import { TenantsAdminTable } from "@/components/admin/TenantsAdminTable";
import { demoAdminReadOnly } from "@/lib/config/env";
import { getAuthContext } from "@/lib/auth/session";

export default async function PlatformAdminPage() {
  const context = await getAuthContext();
  if (!context) redirect("/login");
  if (!context.isPlatformAdmin) redirect("/dashboard");

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-semibold text-emerald-800">Ruang khusus platform</p>
        <h1 className="mt-1 text-3xl font-extrabold text-brand">Administrasi platform</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">Menampilkan agregat tenant dan audit keamanan yang disanitasi. Dokumen mentah dan data batch tenant tidak tersedia di sini.</p>
      </header>
      <AdminOverviewCards />
      <TenantsAdminTable readOnly={demoAdminReadOnly()} />
      <SecurityIncidentsTable />
    </div>
  );
}