import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { GuideCTA, MarketingLayout, PageIntro } from "@/components/marketing/MarketingLayout";
import { checks } from "@/components/marketing/content";
import { createMarketingMetadata } from "@/components/marketing/metadata";

export const metadata: Metadata = createMarketingMetadata(
  "/pemeriksaan",
  "Enam Pemeriksaan Batch | PanenBukti",
  "Pelajari enam aturan yang membantu meninjau kelengkapan dokumen, kecocokan lot, masa berlaku sertifikat, tanggal, alergen, dan isi dokumen.",
);

export default function PemeriksaanPage() {
  return (
    <MarketingLayout activeHref="/pemeriksaan">
      <section className="bg-[#f3f8f5] px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <PageIntro
            eyebrow="Panduan pemeriksaan"
            title="Enam aturan membantu menandai hal yang perlu ditinjau"
            description="AI membantu membaca informasi dari dokumen. Aturan membandingkan nilai dan menandai temuan untuk ditinjau manusia; hasilnya bukan penilaian otomatis tentang keamanan pangan."
          />
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {checks.map(({ icon: Icon, title, description }, index) => (
              <li key={title} className="rounded-2xl border border-emerald-950/10 bg-white p-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">Aturan {index + 1}</span>
                  <span className="grid size-11 place-items-center rounded-xl bg-tint text-brand" aria-hidden="true"><Icon size={21} /></span>
                </div>
                <h2 className="mt-5 text-lg font-bold text-slate-900">{title}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="bg-white px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl items-start gap-4 rounded-2xl border border-amber-300 bg-amber-50 p-6">
          <ShieldCheck size={22} className="mt-0.5 shrink-0 text-amber-900" aria-hidden="true" />
          <div>
            <h2 className="font-bold text-amber-950">Temuan adalah petunjuk, bukan sertifikasi</h2>
            <p className="mt-2 text-sm leading-6 text-amber-950/90">
              Dokumen bisa salah dibaca dan aturan hanya memeriksa informasi yang tersedia. Verifikasi dokumen asli dan konteks produksi; PanenBukti tidak menggantikan regulator, laboratorium, atau penanggung jawab mutu.
            </p>
          </div>
        </div>
      </section>
      <GuideCTA
        title="Pelajari langkah setelah pemeriksaan"
        description="Lihat arti status batch, termasuk klarifikasi, persetujuan, penerbitan, dan kegagalan sistem."
        primaryHref="/hasil"
        primaryLabel="Baca panduan hasil"
        secondaryHref="/alur"
        secondaryLabel="Lihat alur lengkap"
      />
    </MarketingLayout>
  );
}
