import type { Metadata } from "next";
import { Check, ShieldCheck } from "lucide-react";
import { GuideCTA, MarketingLayout, PageIntro } from "@/components/marketing/MarketingLayout";
import { documents } from "@/components/marketing/content";
import { createMarketingMetadata } from "@/components/marketing/metadata";

export const metadata: Metadata = createMarketingMetadata(
  "/dokumen",
  "Persiapan Dokumen | PanenBukti",
  "Ketahui tiga dokumen yang diperlukan untuk audit batch, informasi yang diperiksa, format berkas, batas ukuran, dan cara mempersiapkannya.",
);

export default function DokumenPage() {
  return (
    <MarketingLayout activeHref="/dokumen">
      <section className="bg-white px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <PageIntro
            eyebrow="Panduan dokumen"
            title="Siapkan tiga jenis dokumen untuk batch yang sama"
            description="PanenBukti menggunakan nota bahan baku, log produksi, dan sertifikat pemasok untuk membantu meninjau kesesuaian informasi batch. Email pembeli dan cara penyimpanan juga diperlukan agar pemeriksaan kelengkapan dapat lulus."
          />
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {documents.map(({ icon: Icon, title, summary, fields }) => (
              <article key={title} className="rounded-2xl border border-slate-200 bg-[#fbfdfb] p-6">
                <span className="grid size-11 place-items-center rounded-xl bg-tint text-brand" aria-hidden="true"><Icon size={21} /></span>
                <h2 className="mt-4 text-xl font-bold text-slate-900">{title}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">{summary}</p>
                <h3 className="mt-5 text-sm font-bold text-slate-800">Informasi yang membantu diperiksa</h3>
                <ul className="mt-2 space-y-2 text-sm leading-6 text-slate-700">
                  {fields.map((field) => <li key={field} className="flex gap-2"><Check size={16} className="mt-1 shrink-0 text-emerald-700" aria-hidden="true" />{field}</li>)}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="bg-[#f3f8f5] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-2">
          <article className="rounded-2xl border border-emerald-950/10 bg-white p-6">
            <h2 className="text-xl font-bold text-brand">Format dan batas unggahan</h2>
            <dl className="mt-4 divide-y divide-slate-200 text-sm">
              <div className="flex justify-between gap-4 py-3"><dt className="font-semibold text-slate-700">Format</dt><dd className="text-right text-slate-600">PDF, JPG, PNG, atau WebP</dd></div>
              <div className="flex justify-between gap-4 py-3"><dt className="font-semibold text-slate-700">Ukuran maksimum</dt><dd className="text-right text-slate-600">5 MB per berkas</dd></div>
              <div className="flex justify-between gap-4 py-3"><dt className="font-semibold text-slate-700">Jumlah awal</dt><dd className="text-right text-slate-600">Satu berkas per jenis dokumen</dd></div>
            </dl>
          </article>
          <article className="rounded-2xl border border-emerald-950/10 bg-white p-6">
            <h2 className="text-xl font-bold text-brand">Sebelum mengunggah</h2>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-700">
              <li className="flex gap-2"><Check size={18} className="mt-0.5 shrink-0 text-emerald-700" aria-hidden="true" />Pilih dokumen dari batch dan periode produksi yang sama.</li>
              <li className="flex gap-2"><Check size={18} className="mt-0.5 shrink-0 text-emerald-700" aria-hidden="true" />Pastikan lot, tanggal, dan teks penting terbaca pada berkas.</li>
              <li className="flex gap-2"><Check size={18} className="mt-0.5 shrink-0 text-emerald-700" aria-hidden="true" />Unggah hanya data yang Anda berwenang proses dan hindari informasi rahasia yang tidak diperlukan.</li>
            </ul>
            <div className="mt-5 border-t border-slate-200 pt-4">
              <h3 className="font-bold text-slate-900">Informasi batch di luar tiga berkas</h3>
              <p className="mt-2 text-sm leading-6 text-slate-700">Email pembeli dan cara penyimpanan diperlukan agar aturan kelengkapan lulus. Keduanya dapat diisi saat membuat draf atau saat klarifikasi.</p>
              <p className="mt-2 text-sm leading-6 text-slate-700">Cara penyimpanan akan ditampilkan pada paspor publik jika diterbitkan, sedangkan email pembeli tidak dicantumkan. Tinjau informasi penyimpanan sebelum menyetujui penerbitan.</p>
            </div>
            <p className="mt-5 flex gap-2 border-t border-slate-200 pt-4 text-xs leading-5 text-slate-600">
              <ShieldCheck size={17} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
              Dokumen diproses oleh layanan AI dan penyimpanan yang dikonfigurasi pengelola. Halaman ini tidak menjanjikan kebijakan retensi tertentu.
            </p>
          </article>
        </div>
      </section>
      <GuideCTA
        title="Sudah menyiapkan dokumen?"
        description="Mulai dengan skenario fiktif atau lanjutkan ke area unggah untuk batch Anda."
      />
    </MarketingLayout>
  );
}
