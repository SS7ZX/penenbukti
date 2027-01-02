import Link from "next/link";
import { redirect } from "next/navigation";
import { RecentBatches } from "@/components/app/RecentBatches";
import { getAuthContext } from "@/lib/auth/session";

export default async function DashboardPage() {
  const context = await getAuthContext();
  if (!context) redirect("/login");
  if (context.isPlatformAdmin) redirect("/admin");

  const organization = context.organization;
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-5 border-b border-slate-200 pb-6">
        <div>
          <p className="eyebrow">Ruang kerja organisasi</p>
          <h1 className="mt-2 text-3xl font-extrabold text-brand sm:text-4xl">{organization?.name ?? "Dashboard"}</h1>
          <p className="mt-2 max-w-2xl text-slate-600">Pantau audit, tindak lanjut temuan, dan status paspor dalam satu tempat.</p>
        </div>
        <Link href="/scan" className="btn">Mulai pemeriksaan</Link>
      </header>
      {organization && (
        <section className="grid gap-4 sm:grid-cols-2" aria-label="Ringkasan organisasi">
          <article className="panel">
              <p className="text-sm font-bold text-slate-600">Paket aktif</p>
              <p className="mt-1 text-2xl font-extrabold text-brand">{organization.plan_tier}</p>
              <p className="mt-1 text-sm text-slate-600">{organization.business_category}</p>
          </article>
          <article className="panel">
              <p className="text-sm font-bold text-slate-600">Kuota batch per bulan</p>
              <p className="mt-1 text-2xl font-extrabold text-brand">{organization.monthly_batch_quota}</p>
              <p className="mt-1 text-sm text-slate-600">Berlaku untuk seluruh organisasi.</p>
          </article>
        </section>
      )}
      {!context.activeMembership && <p className="panel" role="status">Tidak ada keanggotaan organisasi aktif pada akun ini.</p>}
      <RecentBatches />
    </div>
  );
}