import Link from "next/link";
import { RegisterForm } from "@/components/auth/RegisterForm";

export default function RegisterPage() {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1fr_1.08fr]">
      <aside className="relative hidden overflow-hidden bg-brand px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between">
        <Link href="/" className="relative text-xl font-extrabold">PanenBukti</Link>
        <div className="relative max-w-md">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-100">Untuk tim mutu pangan</p>
          <h2 className="mt-5 text-4xl font-extrabold leading-tight">Bangun alur pemeriksaan yang dapat ditinjau dan dipertanggungjawabkan.</h2>
          <p className="mt-4 leading-7 text-emerald-100">Buat organisasi, undang tim, dan pastikan keputusan persetujuan tercatat.</p>
        </div>
        <p className="relative text-xs text-emerald-100">Pendaftaran membuat organisasi baru dengan Anda sebagai pemilik.</p>
      </aside>
      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-xl">
          <Link href="/" className="inline-flex min-h-10 items-center text-sm font-bold text-brand">Kembali ke beranda</Link>
          <div className="mt-6">
            <p className="eyebrow">Mulai kelola dokumen</p>
            <h1 className="mt-2 text-4xl font-extrabold text-brand">Buat akun organisasi</h1>
            <p className="mt-3 text-sm leading-6 text-slate-600">Pendaftaran membuat organisasi baru dengan Anda sebagai pemilik.</p>
          </div>
          <div className="mt-6"><RegisterForm /></div>
        </div>
      </section>
    </main>
  );
}