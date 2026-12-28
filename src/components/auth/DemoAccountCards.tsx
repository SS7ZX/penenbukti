"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/components/api";

const DEMO_PRESETS = [
  { preset: "org_owner", title: "Pemilik usaha", detail: "Mengelola batch, tim, pesanan, dan pengaturan." },
  { preset: "qa_approver", title: "Penyetuju QA", detail: "Meninjau temuan dan menyetujui batch dengan SoD." },
  { preset: "operator", title: "Operator", detail: "Mengunggah dokumen dan mengelola pemenuhan pesanan." },
  { preset: "org_b_owner", title: "Pemilik usaha lain", detail: "Menguji batas isolasi tenant." },
  { preset: "super_admin", title: "Admin platform", detail: "Melihat agregat tenant dan insiden keamanan." },
] as const;

export function DemoAccountCards() {
  const router = useRouter();
  const [busyPreset, setBusyPreset] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function login(preset: (typeof DEMO_PRESETS)[number]["preset"]) {
    setBusyPreset(preset);
    setError("");
    try {
      const result = await api<{ redirect_to: string }>("/api/auth/demo-login", { preset });
      router.replace(result.redirect_to);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Akun demo belum tersedia.");
      setBusyPreset(null);
    }
  }

  return (
    <section className="mt-6 border-t border-slate-200 pt-5" aria-labelledby="demo-account-heading">
      <h2 id="demo-account-heading" className="font-bold text-brand">Coba akun demo</h2>
      <p className="mt-1 text-sm text-slate-600">Pilih peran untuk menjelajahi alur dan batas akses.</p>
      {error && <p role="alert" className="mt-3 rounded bg-red-50 p-3 text-sm text-crit">{error}</p>}
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {DEMO_PRESETS.map((item) => (
          <button key={item.preset} className="rounded-lg border border-slate-300 p-3 text-left hover:border-brand hover:bg-tint disabled:opacity-50" type="button" disabled={busyPreset !== null} onClick={() => login(item.preset)}>
            <span className="block font-semibold text-brand">{busyPreset === item.preset ? "Menyiapkan sesi..." : item.title}</span>
            <span className="mt-1 block text-xs text-slate-600">{item.detail}</span>
          </button>
        ))}
      </div>
    </section>
  );
}