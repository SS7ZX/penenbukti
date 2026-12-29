import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import { DemoAccountCards } from "@/components/auth/DemoAccountCards";
import { demoModeEnabled } from "@/lib/config/env";

export default function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1fr_1.08fr]">
      <Suspense fallback={<p className="panel w-full max-w-lg" role="status">Memuat halaman masuk...</p>}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LoginContent({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const params = await searchParams;
  const nextPath = typeof params.next === "string" ? params.next : "";

  return (
    <>
      <aside className="relative hidden overflow-hidden bg-brand px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between">
        <Link href="/" className="relative text-xl font-extrabold">PanenBukti</Link>
        <div className="relative max-w-md">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-100">Ruang kerja aman</p>
          <h2 className="mt-5 text-4xl font-extrabold leading-tight">Kelola bukti batch tanpa kehilangan jejak keputusan.</h2>
          <p className="mt-4 leading-7 text-emerald-100">Satu ruang untuk pemeriksaan dokumen, klarifikasi, persetujuan, dan paspor digital.</p>
        </div>
        <p className="relative text-xs text-emerald-100">AI membantu membaca. Aturan menandai temuan. Manusia memutuskan.</p>
      </aside>
      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <Link href="/" className="inline-flex min-h-10 items-center text-sm font-bold text-brand">Kembali ke beranda</Link>
          <div className="mt-8">
            <p className="eyebrow">Akses organisasi</p>
            <h1 className="mt-2 text-4xl font-extrabold text-brand">Masuk</h1>
            <p className="mt-3 text-sm leading-6 text-slate-600">Masuk untuk mengelola audit, tim, dan pesanan organisasi Anda.</p>
          </div>
          <div className="mt-7">
            <LoginForm nextPath={nextPath} />
            {demoModeEnabled() && <DemoAccountCards />}
          </div>
        </div>
      </section>
    </>
  );
}