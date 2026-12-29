"use client";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/components/api";
import { IntegrityHashBadge } from "@/components/verify/IntegrityHashBadge";
import { PassportPublicCard, type PublicPayload } from "@/components/verify/PassportPublicCard";
import { SampleOrderButton } from "@/components/verify/SampleOrderButton";
import { Header } from "@/components/layout/Header";

type Data = { integrity_valid: boolean; passport: { canonical_payload: PublicPayload; payload_sha256: string }; recent_order_status: string | null };

export function VerifyView() {
  const { kode } = useParams<{ kode: string }>();
  const [d, setD] = useState<Data>(), [error, setError] = useState("");
  const load = useCallback(() => { api<Data>(`/api/verify/${encodeURIComponent(kode)}`).then(setD).catch((e: Error) => setError(e.message)); }, [kode]);
  useEffect(load, [load]);
  if (!d) return (
    <>
      <Header />
      <main className="mx-auto max-w-lg px-4 py-16">
        <section className="panel" role={error ? "alert" : "status"} aria-live="polite">
          <p className="eyebrow">Verifikasi paspor</p>
          <h1 className="mt-2 text-2xl font-extrabold text-brand">{error ? "Paspor tidak dapat diverifikasi" : "Memeriksa paspor"}</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">{error || "Sedang memeriksa sidik digital dan data publik paspor."}</p>
        </section>
      </main>
    </>
  );
  return (
    <>
      <Header />
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-8 sm:py-12">
        <header>
          <p className="eyebrow">Halaman verifikasi publik</p>
          <h1 className="mt-2 text-3xl font-extrabold text-brand">Paspor batch pangan</h1>
        </header>
        <IntegrityHashBadge valid={d.integrity_valid} hash={d.passport.payload_sha256} />
        <PassportPublicCard p={d.passport.canonical_payload} />
        {d.recent_order_status && <p className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700">Status pesanan terakhir: <strong>{d.recent_order_status}</strong></p>}
        {d.integrity_valid && <SampleOrderButton code={kode} onRefresh={load} />}
      </main>
    </>
  );
}
