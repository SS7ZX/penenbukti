import type { Metadata } from "next";
import { FileText, ShieldCheck, UserRoundCheck, Workflow } from "lucide-react";
import { GuideCTA, MarketingLayout, PageIntro } from "@/components/marketing/MarketingLayout";
import { workflowSteps } from "@/components/marketing/content";
import { createMarketingMetadata } from "@/components/marketing/metadata";

export const metadata: Metadata = createMarketingMetadata(
  "/alur",
  "Cara Kerja | PanenBukti",
  "Pelajari tahapan PanenBukti dari unggah tiga dokumen sampai pemeriksaan, klarifikasi, persetujuan mutu, dan penerbitan paspor.",
);

export default function AlurPage() {
  return (
    <MarketingLayout activeHref="/alur">
      <section className="bg-white px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <PageIntro
            eyebrow="Panduan alur"
            title="Dari dokumen masuk sampai paspor diterbitkan"
            description="Setiap batch melewati pemeriksaan dan tinjauan manusia. Unggah saja tidak langsung menerbitkan paspor."
          />
          <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {workflowSteps.map(({ number, title, description, detail, icon: Icon }) => (
              <li key={number} className="rounded-2xl border border-slate-200 bg-[#fbfdfb] p-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-emerald-800">{number}</span>
                  <span className="grid size-11 place-items-center rounded-xl bg-tint text-brand" aria-hidden="true"><Icon size={22} /></span>
                </div>
                <h2 className="mt-6 text-lg font-bold text-slate-900">{title}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-700">{description}</p>
                <p className="mt-3 border-t border-slate-200 pt-3 text-sm leading-6 text-slate-600">{detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="bg-[#f3f8f5] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-5 md:grid-cols-3">
          <article className="rounded-2xl border border-emerald-950/10 bg-white p-5">
            <FileText size={21} aria-hidden="true" className="text-brand" />
            <h2 className="mt-4 font-bold text-slate-900">AI membantu membaca</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Nilai hasil pembacaan tetap perlu dibandingkan dengan dokumen sumber karena ekstraksi dapat keliru.</p>
          </article>
          <article className="rounded-2xl border border-emerald-950/10 bg-white p-5">
            <Workflow size={21} aria-hidden="true" className="text-brand" />
            <h2 className="mt-4 font-bold text-slate-900">Aturan menandai hal yang perlu diperiksa</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Pemeriksaan aturan membantu meninjau kelengkapan, kecocokan data, tanggal, sertifikat, alergen, dan isi dokumen.</p>
          </article>
          <article className="rounded-2xl border border-emerald-950/10 bg-white p-5">
            <UserRoundCheck size={21} aria-hidden="true" className="text-brand" />
            <h2 className="mt-4 font-bold text-slate-900">Manusia bertanggung jawab atas keputusan</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Penanggung jawab mutu memeriksa bukti dan menyetujui penerbitan. PanenBukti bukan sertifikasi resmi atau penilaian regulator.</p>
          </article>
        </div>
        <div className="mx-auto mt-6 flex max-w-7xl items-start gap-3 rounded-xl border border-emerald-900/10 bg-white p-5 text-sm leading-6 text-slate-700">
          <ShieldCheck size={20} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
          <p><strong className="text-slate-900">Tidak ada persetujuan otomatis.</strong> Penerbitan menunggu semua aturan lulus dan tindakan penanggung jawab mutu.</p>
        </div>
      </section>
      <GuideCTA
        title="Siapkan dokumen yang diperlukan"
        description="Tinjau jenis dokumen dan batas unggahan sebelum memulai pemeriksaan."
        primaryHref="/dokumen"
        primaryLabel="Buka panduan dokumen"
        secondaryHref="/scan#contoh"
        secondaryLabel="Coba skenario contoh"
      />
    </MarketingLayout>
  );
}
