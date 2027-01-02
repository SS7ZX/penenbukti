import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { AppSidebar } from "@/components/app/AppSidebar";
import { getAuthContext } from "@/lib/auth/session";
import { connection } from "next/server";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AuthenticatedLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen p-8 text-center" role="status">Memuat ruang kerja...</div>}>
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}

async function AuthenticatedShell({ children }: { children: ReactNode }) {
  await connection();
  const context = await getAuthContext();
  if (!context) redirect("/login");

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <AppSidebar context={context} />
      <main className="min-w-0 p-4 pb-24 sm:p-7 sm:pb-28 lg:p-9 lg:pb-9">
        <div className="mx-auto w-full max-w-7xl">{children}</div>
      </main>
      {!context.isPlatformAdmin && !context.activeMembership && (
        <div className="fixed inset-x-4 bottom-4 z-20 mx-auto max-w-xl rounded-lg border border-amber-300 bg-amber-50 p-4 shadow-lg" role="status">
          Akun ini belum memiliki organisasi aktif. Minta pemilik organisasi mengundang Anda atau hubungi administrator. <Link className="font-semibold underline" href="/scan">Kembali ke pra-audit</Link>
        </div>
      )}
    </div>
  );
}