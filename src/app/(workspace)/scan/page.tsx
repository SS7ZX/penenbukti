"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, FileCheck2, ShieldCheck } from "lucide-react";
import { api } from "@/components/api";
import { Header } from "@/components/layout/Header";
import { DisclaimerBanner } from "@/components/layout/DisclaimerBanner";
import { ScenarioCards } from "@/components/workspace/ScenarioCards";
import { UploadDropzone } from "@/components/workspace/UploadDropzone";
import { StatusBadge } from "@/components/ui/StatusBadge";

type Row = { id: string; batch_code: string; product_name: string; status: string };

export default function Home() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [rowsLoading, setRowsLoading] = useState(true);
  const [rowsError, setRowsError] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyMessage, setBusyMessage] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let active = true;
    api<Row[]>("/api/batches")
      .then((data) => { if (active) setRows(data); })
      .catch((error: Error) => { if (active) setRowsError(error.message); })
      .finally(() => { if (active) setRowsLoading(false); });
    return () => { active = false; };
  }, []);

  const start = async (url: string, body: object | FormData) => {
    const isScenario = url === "/api/scenarios/load";
    setBusy(true);
    setActionError("");
    setBusyMessage(isScenario
      ? "Menyiapkan skenario dan menjalankan audit. Anda akan dialihkan setelah proses selesai."
      : "Mengunggah dokumen dan membuat batch. Setelah dialihkan, mulai audit dari halaman batch.");
    try {
      const data = await api<{ batch_id?: string; id?: string }>(url, body);
      const batchId = data.batch_id ?? data.id;
      if (!batchId) throw new Error("Respons server tidak menyertakan ID batch.");
      router.push(`/audit/${batchId}`);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Batch tidak dapat disiapkan.");
      setBusy(false);
      setBusyMessage("");
    }
  };
  return (
    <>
      <Header />
      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <section className="grid items-start gap-8 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="space-y-4">
            <p className="text-sm font-bold uppercase tracking-wider text-emerald-800">Mulai pemeriksaan</p>
            <h1 className="text-4xl font-extrabold leading-tight text-brand sm:text-5xl">Periksa dokumen batch sebelum diterbitkan</h1>
            <p className="max-w-xl text-lg leading-7 text-slate-700">
              Pilih skenario fiktif untuk mencoba alur, atau unggah tiga dokumen untuk batch Anda. AI membantu membaca; temuan perlu ditinjau dan keputusan akhir tetap pada penanggung jawab mutu.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/dokumen" className="inline-flex min-h-11 items-center gap-2 font-semibold text-brand underline underline-offset-4">
                Panduan dokumen<FileCheck2 size={17} aria-hidden="true" />
              </Link>
              <Link href="/alur" className="inline-flex min-h-11 items-center gap-2 font-semibold text-brand underline underline-offset-4">
                Lihat tahapan<ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div id="contoh" className="scroll-mt-32">
            <p className="mb-3 text-sm font-bold uppercase tracking-wider text-emerald-800">Pilihan 1 · Coba tanpa dokumen produksi</p>
            <ScenarioCards busy={busy} onPick={(scenarioKey) => start("/api/scenarios/load", { scenario_key: scenarioKey })} />
          </div>
        </section>

        <DisclaimerBanner />
        {actionError && <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 font-semibold text-crit">{actionError}</p>}
        {busy && <p role="status" aria-live="polite" className="rounded-lg bg-tint p-4 font-semibold text-brand">{busyMessage}</p>}

        <section id="unggah" className="scroll-mt-32 grid gap-5 lg:grid-cols-[0.75fr_1.25fr] lg:items-start">
          <div>
            <p className="text-sm font-bold uppercase tracking-wider text-emerald-800">Pilihan 2 · Batch Anda</p>
            <h2 className="mt-2 text-2xl font-extrabold text-brand">Unggah tiga dokumen untuk satu batch</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Siapkan nota bahan baku, log produksi, dan sertifikat pemasok untuk batch yang sama. Email pembeli dan cara penyimpanan juga diperlukan agar aturan kelengkapan lulus. Setelah unggahan, mulai audit dari halaman batch.
            </p>
          </div>
          <UploadDropzone busy={busy} onSubmit={(data) => start("/api/batches", data)} />
        </section>

        <section aria-labelledby="recent" className="panel">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="recent" className="text-lg font-bold text-brand">Batch terbaru</h2>
              <p className="mt-1 text-sm text-slate-600">Buka batch untuk meninjau status, temuan, dan tindakan berikutnya.</p>
            </div>
          </div>
          {rowsLoading ? (
            <p role="status" className="mt-4 text-sm text-slate-600">Memuat daftar batch…</p>
          ) : rowsError ? (
            <p role="alert" className="mt-4 text-sm font-semibold text-crit">{rowsError}</p>
          ) : rows.length === 0 ? (
            <p className="mt-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-700">Belum ada batch di ruang kerja ini. Pilih skenario fiktif atau unggah dokumen untuk memulai.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-200">
              {rows.map((row) => (
                <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <Link href={`/audit/${row.id}`} className="font-semibold text-brand underline underline-offset-4">
                    {row.product_name}<span className="ml-2 font-mono text-xs text-slate-600">{row.batch_code}</span>
                  </Link>
                  <StatusBadge status={row.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
        <p className="flex items-start gap-2 text-xs leading-5 text-slate-600">
          <ShieldCheck size={16} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
          Hasil pemeriksaan adalah bantuan pra-audit, bukan sertifikasi atau jaminan keamanan pangan.
        </p>
      </main>
    </>
  );
}
