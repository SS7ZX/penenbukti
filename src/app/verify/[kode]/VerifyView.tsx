"use client";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/components/api";
import { IntegrityHashBadge } from "@/components/verify/IntegrityHashBadge";
import { PassportPublicCard, type PublicPayload } from "@/components/verify/PassportPublicCard";
import { SampleOrderButton } from "@/components/verify/SampleOrderButton";
import { Header } from "@/components/layout/Header";

type Data = {
  integrity_valid: boolean;
  passport: {
    canonical_payload: PublicPayload;
    payload_sha256: string;
    is_sandbox?: boolean;
    self_approved_by_owner?: boolean;
  };
};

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
        {d.passport.is_sandbox === true && (
          <p role="note" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm font-medium text-amber-900">
            Mode Simulasi: Paspor ini dibuat dari data fiktif untuk demonstrasi.
          </p>
        )}
        {d.passport.self_approved_by_owner === true && (
          <p role="note" className="rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm font-medium text-slate-800">
            Disetujui mandiri oleh pemilik usaha.
          </p>
        )}
        <PassportPublicCard p={d.passport.canonical_payload} />
        {d.integrity_valid && (
          <div className="flex flex-wrap gap-2">
            <a className="btn inline-block" href={`/api/verify/${encodeURIComponent(kode)}/pdf`}>
              Unduh PDF Paspor
            </a>
          </div>
        )}
        {d.integrity_valid && <SampleOrderButton code={kode} onRefresh={load} />}
      </main>
    </>
  );
}
