import Link from "next/link";
import { RegisterForm } from "@/components/auth/RegisterForm";

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-tint px-4 py-10">
      <section className="panel w-full max-w-xl">
        <Link href="/" className="text-sm font-bold text-brand underline">← PanenBukti</Link>
        <p className="mt-5 text-xs font-bold uppercase tracking-widest text-emerald-700">Mulai kelola dokumen</p>
        <h1 className="mt-1 text-3xl font-extrabold text-brand">Buat akun organisasi</h1>
        <p className="mb-6 mt-2 text-sm text-slate-600">Pendaftaran membuat organisasi baru dengan Anda sebagai pemilik.</p>
        <RegisterForm />
      </section>
    </main>
  );
}