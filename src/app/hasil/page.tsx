import type { Metadata } from "next";
import { GuideCTA, MarketingLayout, PageIntro } from "@/components/marketing/MarketingLayout";
import { resultStatuses } from "@/components/marketing/content";
import { createMarketingMetadata } from "@/components/marketing/metadata";

export const metadata: Metadata = createMarketingMetadata(
  "/hasil",
  "Memahami Hasil Pemeriksaan | PanenBukti",
  "Pahami arti status batch PanenBukti dan langkah tindak lanjut dari dokumen diterima sampai klarifikasi, persetujuan, dan paspor terbit.",
);

const toneClasses: Record<string, string> = {
  neutral: "border-slate-300 bg-white",
  progress: "border-sky-300 bg-white",
  warning: "border-amber-300 bg-white",
  success: "border-emerald-300 bg-white",
  published: "border-brand/30 bg-white",
  error: "border-red-300 bg-white",
};

export default function HasilPage() {
  return (
    <MarketingLayout activeHref="/hasil">
      <section className="bg-white px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <PageIntro
            eyebrow="Panduan hasil"
            title="Status batch menjelaskan apa yang perlu dilakukan"
            description="Status membantu tim mengikuti progres. Status bukan pengganti pemeriksaan dokumen sumber atau keputusan penanggung jawab mutu."
          />
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {resultStatuses.map(({ label, title, description, tone }) => (
              <li key={label} className={`rounded-2xl border p-6 ${toneClasses[tone]}`}>
                <div className="flex items-center justify-between gap-4">
                  <span className="font-mono text-xs font-bold text-slate-500">STATUS BATCH</span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-800">{label}</span>
                </div>
                <h2 className="mt-5 text-lg font-bold text-slate-900">{title}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
            Jika status menunjukkan gagal diproses, jangan anggap batch lulus. Tinjau pesan yang muncul dan jalankan ulang bila tersedia.
          </p>
        </div>
      </section>
      <GuideCTA
        title="Tinjau pemeriksaan yang menghasilkan status"
        description="Pelajari enam aturan dan batas makna temuan sebelum menindaklanjuti batch."
        primaryHref="/pemeriksaan"
        primaryLabel="Baca enam pemeriksaan"
        secondaryHref="/alur"
        secondaryLabel="Kembali ke alur"
      />
    </MarketingLayout>
  );
}
