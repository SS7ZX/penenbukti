"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api } from "@/components/api";

export function RegisterForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const result = await api<{ redirect_to: string }>("/api/auth/register", {
        full_name: String(form.get("full_name") ?? ""),
        email: String(form.get("email") ?? ""),
        password: String(form.get("password") ?? ""),
        org_name: String(form.get("org_name") ?? ""),
        business_category: String(form.get("business_category") ?? "").trim() || undefined,
      });
      router.replace(result.redirect_to);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Pendaftaran gagal. Periksa kembali data Anda.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="register-name" className="font-semibold">Nama lengkap</label>
        <input id="register-name" className="field" name="full_name" autoComplete="name" required minLength={1} maxLength={100} />
      </div>
      <div>
        <label htmlFor="register-email" className="font-semibold">Email</label>
        <input id="register-email" className="field" name="email" type="email" inputMode="email" autoComplete="email" spellCheck={false} required maxLength={254} />
      </div>
      <div>
        <label htmlFor="register-password" className="font-semibold">Kata sandi</label>
        <input id="register-password" className="field" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} aria-describedby="password-hint" />
        <p id="password-hint" className="mt-1 text-xs text-slate-600">Minimal 8 karakter.</p>
      </div>
      <div>
        <label htmlFor="register-org" className="font-semibold">Nama usaha / organisasi</label>
        <input id="register-org" className="field" name="org_name" required minLength={2} maxLength={120} />
      </div>
      <div>
        <label htmlFor="register-category" className="font-semibold">Kategori usaha</label>
        <input id="register-category" className="field" name="business_category" defaultValue="Pangan Olahan Lokal" minLength={2} maxLength={100} />
      </div>
      {error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm font-semibold text-crit">{error}</p>}
      <button className="btn w-full" type="submit" disabled={busy}>
        {busy ? "Membuat akun..." : "Buat akun"}
      </button>
      <p className="text-center text-sm">
        Sudah terdaftar? <Link className="font-semibold text-brand underline" href="/login">Masuk</Link>
      </p>
    </form>
  );
}