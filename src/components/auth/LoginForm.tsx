"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api } from "@/components/api";

export function LoginForm({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const result = await api<{ redirect_to: string }>("/api/auth/login", {
        email: String(form.get("email") ?? ""),
        password: String(form.get("password") ?? ""),
        next: nextPath,
      });
      router.replace(result.redirect_to);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal masuk. Coba lagi.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="login-email" className="font-semibold">Email</label>
        <input id="login-email" className="field" name="email" type="email" inputMode="email" autoComplete="email" spellCheck={false} required maxLength={254} />
      </div>
      <div>
        <label htmlFor="login-password" className="font-semibold">Kata sandi</label>
        <input id="login-password" className="field" name="password" type="password" autoComplete="current-password" required maxLength={128} />
      </div>
      {error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm font-semibold text-crit">{error}</p>}
      <button className="btn w-full" type="submit" disabled={busy}>
        {busy ? "Memverifikasi..." : "Masuk"}
      </button>
      <p className="text-center text-sm">
        Belum punya akun? <Link className="font-semibold text-brand underline" href="/register">Buat akun organisasi</Link>
      </p>
    </form>
  );
}