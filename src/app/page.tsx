import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Check, ClipboardCheck, FileSearch, ShieldCheck } from "lucide-react";
import { MarketingLayout } from "@/components/marketing/MarketingLayout";
import { guidePages } from "@/components/marketing/content";
import { createMarketingMetadata } from "@/components/marketing/metadata";

export const metadata: Metadata = createMarketingMetadata(
  "/",
  "PanenBukti | Pra-audit dokumen batch pangan",
  "Bantu produsen pangan menata dokumen batch dan meninjau temuan sebelum penanggung jawab mutu menyetujui paspor digital.",
);

function BatchPreview() {
  return (
    <section className="relative mx-auto w-full max-w-xl" aria-label="Ilustrasi ringkasan pemeriksaan batch">
      <div className="absolute -inset-4 rounded-4xl bg-emerald-100/70" aria-hidden="true" />
      <div className="relative overflow-hidden rounded-2xl border border-emerald-900/10 bg-white shadow-xl shadow-emerald-950/10">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-tint text-brand" aria-hidden="true"><ClipboardCheck size={21} /></span>
            <div>
              <p className="font-bold text-slate-900">Ringkasan pemeriksaan</p>
              <p className="text-xs text-slate-600">Ilustrasi, bukan hasil produksi</p>
            </div>
          </div>
          <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-950">Perlu ditinjau</span>
        </div>
        <div className="space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Produk contoh</p><h2 className="mt-1 text-xl font-extrabold text-brand">Kopi Arabika Gayo</h2></div>
            <span className="font-mono text-xs text-slate-500">BATCH-CONTOH</span>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="flex items-center gap-2 font-bold text-amber-950"><FileSearch size={18} aria-hidden="true" />Periksa kecocokan kode lot</p>
            <p className="mt-1 text-sm leading-6 text-amber-950/90">Temuan perlu dibandingkan dengan nota bahan dan catatan produksi.</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            {["3 jenis dokumen", "6 aturan ditinjau", "Menunggu keputusan QA"].map((item) => (
              <p key={item} className="rounded-lg bg-slate-50 px-3 py-2.5 text-center text-xs font-semibold text-slate-700">{item}</p>
            ))}
          </div>
          <p className="border-t border-slate-200 pt-3 text-xs leading-5 text-slate-600">
            Tampilan ini hanya ilustrasi alur. Hasil dan langkah tindak lanjut berbeda untuk setiap batch.
          </p>
        </div>
      </div>
    </section>
  );
}

export default function LandingPage() {
  return (
    <MarketingLayout>
      <section className="relative overflow-hidden bg-[#f3f8f5]">
        <div className="pointer-events-none absolute -right-36 -top-32 size-128 rounded-full border-[4rem] border-emerald-100/70" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-64 -left-40 size-120 rounded-full border-[3rem] border-emerald-100/50" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-24">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-emerald-900/10 bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-brand">
              <span className="size-2 rounded-full bg-emerald-600" aria-hidden="true" />Pra-audit internal untuk produsen pangan
            </p>
            <h1 className="mt-6 max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-tight text-brand sm:text-5xl lg:text-6xl">
              Siapkan bukti batch pangan sebelum dibagikan ke pembeli
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-700">
              PanenBukti membantu menata dokumen batch dan meninjau hal yang perlu diperiksa. AI membantu membaca, aturan menandai temuan, dan tim Anda tetap menentukan keputusan.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/scan#contoh" className="btn min-h-12 gap-2">Lihat contoh dengan data fiktif<ArrowRight size={17} aria-hidden="true" /></Link>
              <Link href="/alur" className="btn-alt min-h-12 gap-2">Pelajari cara kerja<ArrowRight size={17} aria-hidden="true" /></Link>
            </div>
            <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-slate-700">
              <li className="flex items-center gap-2"><Check size={16} className="text-emerald-700" aria-hidden="true" />Tiga dokumen batch</li>
              <li className="flex items-center gap-2"><Check size={16} className="text-emerald-700" aria-hidden="true" />Enam aturan pemeriksaan</li>
              <li className="flex items-center gap-2"><Check size={16} className="text-emerald-700" aria-hidden="true" />Persetujuan manusia</li>
            </ul>
          </div>
          <BatchPreview />
        </div>
      </section>

      <section className="border-y border-emerald-950/10 bg-brand text-white">
        <div className="mx-auto grid max-w-7xl gap-5 px-4 py-7 sm:px-6 md:grid-cols-[auto_1fr] md:items-center lg:px-8">
          <span className="grid size-12 place-items-center rounded-xl bg-white/10" aria-hidden="true"><ShieldCheck size={24} /></span>
          <p className="max-w-5xl text-sm leading-6 text-emerald-50 sm:text-base">
            <strong className="text-white">Batas penggunaan:</strong> PanenBukti bukan sertifikasi resmi dan tidak menggantikan pemeriksaan regulator, laboratorium, atau penanggung jawab mutu.
          </p>
        </div>
      </section>

      <section aria-labelledby="start-options" className="bg-[#f3f8f5] px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-wider text-emerald-800">Mulai sesuai kebutuhan</p>
            <h2 id="start-options" className="mt-2 text-3xl font-extrabold text-brand sm:text-4xl">Coba alurnya atau siapkan batch Anda</h2>
            <p className="mt-4 leading-7 text-slate-600">Anda bisa mengenal proses dengan data fiktif terlebih dahulu. Jika ingin memeriksa batch sendiri, siapkan dokumennya sebelum mengunggah.</p>
          </div>
          <div className="mt-8 grid gap-5 lg:grid-cols-2">
            <article className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 sm:p-7">
              <span className="grid size-11 place-items-center rounded-xl bg-tint text-brand" aria-hidden="true"><ClipboardCheck size={21} /></span>
              <p className="mt-5 text-sm font-bold uppercase tracking-wide text-emerald-800">Untuk mengenal alur</p>
              <h3 className="mt-2 text-2xl font-extrabold text-brand">Coba dengan data fiktif</h3>
              <p className="mt-3 flex-1 leading-7 text-slate-600">Pilih skenario untuk melihat proses pemeriksaan dari awal. Sistem membuat batch contoh dan langsung menjalankan audit. Hasilnya bukan penilaian untuk produk atau dokumen Anda.</p>
              <Link href="/scan#contoh" className="btn mt-6 min-h-12 gap-2 self-start">Coba skenario fiktif<ArrowRight size={17} aria-hidden="true" /></Link>
            </article>
            <article className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 sm:p-7">
              <span className="grid size-11 place-items-center rounded-xl bg-tint text-brand" aria-hidden="true"><FileSearch size={21} /></span>
              <p className="mt-5 text-sm font-bold uppercase tracking-wide text-emerald-800">Untuk meninjau batch Anda</p>
              <h3 className="mt-2 text-2xl font-extrabold text-brand">Siapkan dokumen batch</h3>
              <ol className="mt-4 flex-1 space-y-3">
                <li className="flex gap-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-tint text-xs font-bold text-brand">1</span>
                  <div><p className="font-semibold text-slate-800">Siapkan dokumen dan informasi batch</p><p className="mt-1 text-sm leading-6 text-slate-600">Satu nota bahan baku, satu log produksi, dan satu sertifikat pemasok untuk batch yang sama. Email pembeli dan cara penyimpanan juga diperlukan agar aturan kelengkapan lulus.</p></div>
                </li>
                <li className="flex gap-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-tint text-xs font-bold text-brand">2</span>
                  <div><p className="font-semibold text-slate-800">Unggah lalu mulai audit</p><p className="mt-1 text-sm leading-6 text-slate-600">Gunakan PDF, JPG, PNG, atau WebP, maksimal 5 MB per berkas. Setelah unggah, mulai audit dari halaman batch.</p></div>
                </li>
                <li className="flex gap-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-tint text-xs font-bold text-brand">3</span>
                  <div><p className="font-semibold text-slate-800">Tinjau sebelum diterbitkan</p><p className="mt-1 text-sm leading-6 text-slate-600">Periksa temuan dan lengkapi informasi bila perlu. Penerbitan menunggu seluruh enam aturan lulus serta persetujuan penanggung jawab mutu.</p></div>
                </li>
              </ol>
              <p className="mt-4 text-xs leading-5 text-slate-600">Unggah hanya dokumen yang Anda berwenang proses.</p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link href="/dokumen" className="btn-alt min-h-12 gap-2">Lihat syarat dokumen<ArrowRight size={17} aria-hidden="true" /></Link>
                <Link href="/scan#unggah" className="btn min-h-12 gap-2">Buka area unggah<ArrowRight size={17} aria-hidden="true" /></Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="bg-white px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-wider text-emerald-800">Jelajahi panduan</p>
            <h2 className="mt-2 text-3xl font-extrabold text-brand sm:text-4xl">Buka halaman sesuai hal yang ingin Anda ketahui</h2>
            <p className="mt-4 leading-7 text-slate-600">Setiap panduan membahas satu bagian secara terpisah agar informasi dokumen, pemeriksaan, hasil, dan paspor mudah ditemukan.</p>
          </div>
          <nav aria-label="Panduan PanenBukti" className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {guidePages.map(({ href, title, description, icon: Icon }) => (
              <Link key={href} href={href} className="group rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-emerald-700 hover:bg-[#fbfdfb] focus-visible:outline-offset-4">
                <span className="grid size-11 place-items-center rounded-xl bg-tint text-brand" aria-hidden="true"><Icon size={21} /></span>
                <span className="mt-4 flex items-center justify-between gap-3 font-bold text-slate-900">
                  {title}<ArrowRight size={17} className="shrink-0 text-brand transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </span>
                <span className="mt-2 block text-sm leading-6 text-slate-600">{description}</span>
              </Link>
            ))}
          </nav>
        </div>
      </section>
    </MarketingLayout>
  );
}
