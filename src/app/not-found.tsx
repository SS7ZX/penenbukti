import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, SearchX } from "lucide-react";

export const metadata: Metadata = {
  title: "Halaman tidak ditemukan",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main className="flex min-h-[75vh] items-center justify-center bg-[#f3f8f5] px-4 py-12">
      <section className="w-full max-w-xl rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-sm sm:p-9">
        <span className="grid size-12 place-items-center rounded-xl bg-tint text-brand" aria-hidden="true"><SearchX size={25} /></span>
        <p className="mt-6 font-mono text-sm font-bold tracking-widest text-emerald-800">404</p>
        <h1 className="mt-2 text-3xl font-extrabold text-brand">Halaman ini tidak ditemukan</h1>
        <p className="mt-3 leading-7 text-slate-700">Tautannya mungkin salah atau halamannya sudah dipindahkan. Pilih tujuan berikut untuk melanjutkan.</p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link href="/" className="btn gap-2"><ArrowLeft size={17} aria-hidden="true" /> Beranda PanenBukti</Link>
          <Link href="/scan#contoh" className="btn-alt gap-2">Coba pemeriksaan contoh <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
      </section>
    </main>
  );
}
