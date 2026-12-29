"use client";

import Link from "next/link";

export function ErrorRecovery({
  status,
  title,
  description,
  onRetry,
  reference,
}: {
  status: string;
  title: string;
  description: string;
  onRetry?: () => void;
  reference?: string;
}) {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#f3f8f5] px-4 py-12">
      <section className="w-full max-w-xl rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-sm sm:p-9">
        <p className="mt-6 font-mono text-sm font-bold tracking-widest text-emerald-800">{status}</p>
        <h1 className="mt-2 text-3xl font-extrabold text-brand">{title}</h1>
        <p className="mt-3 leading-7 text-slate-700">{description}</p>
        {reference && <p className="mt-4 text-xs text-slate-500">Kode bantuan: <code>{reference}</code></p>}
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          {onRetry && (
            <button type="button" className="btn" onClick={onRetry}>
              Coba lagi
            </button>
          )}
          <Link href="/" className="btn-alt">
            Kembali ke beranda
          </Link>
          <Link href="/scan#contoh" className="inline-flex min-h-11 items-center justify-center rounded-md px-3 font-semibold text-brand hover:bg-tint">
            Coba contoh
          </Link>
        </div>
      </section>
    </main>
  );
}
