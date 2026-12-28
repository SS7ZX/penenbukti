import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import { DemoAccountCards } from "@/components/auth/DemoAccountCards";
import { demoModeEnabled } from "@/lib/config/env";

export default function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-tint px-4 py-10">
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
    <section className="panel w-full max-w-lg">
      <Link href="/" className="text-sm font-bold text-brand underline">← PanenBukti</Link>
      <p className="mt-5 text-xs font-bold uppercase tracking-widest text-emerald-700">Ruang kerja aman</p>
      <h1 className="mt-1 text-3xl font-extrabold text-brand">Masuk</h1>
      <p className="mb-6 mt-2 text-sm text-slate-600">Masuk untuk mengelola audit, tim, dan pesanan organisasi Anda.</p>
      <LoginForm nextPath={nextPath} />
      {demoModeEnabled() && <DemoAccountCards />}
    </section>
  );
}