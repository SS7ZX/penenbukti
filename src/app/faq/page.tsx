import Link from "next/link";
import type { Metadata } from "next";
import { GuideCTA, MarketingLayout, PageIntro } from "@/components/marketing/MarketingLayout";
import { faqs } from "@/components/marketing/content";
import { createMarketingMetadata } from "@/components/marketing/metadata";

export const metadata: Metadata = createMarketingMetadata(
  "/faq",
  "Pertanyaan Umum | PanenBukti",
  "Jawaban tentang dokumen batch, pemeriksaan AI, klarifikasi, persetujuan manusia, paspor publik, serta batas penggunaan PanenBukti.",
);

export default function FaqPage() {
  return (
    <MarketingLayout activeHref="/faq">
      <section className="bg-[#f3f8f5] px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.7fr_1.3fr]">
          <PageIntro
            eyebrow="Pertanyaan umum"
            title="Jawaban sebelum Anda mulai"
            description="Informasi praktis tentang dokumen, hasil pemeriksaan, privasi paspor, dan tanggung jawab pengguna."
          />
          <div className="space-y-3">
            {faqs.map(({ question, answer, href, linkLabel }) => (
              <details key={question} className="group rounded-xl border border-emerald-950/10 bg-white p-5">
                <summary className="font-bold text-slate-900">
                  {question}
                </summary>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">{answer}</p>
                {href && linkLabel && <Link href={href} className="mt-3 inline-flex min-h-10 items-center text-sm font-bold text-brand underline underline-offset-4">{linkLabel}</Link>}
              </details>
            ))}
          </div>
        </div>
      </section>
      <GuideCTA
        title="Masih ingin mencoba sebelum memakai dokumen sendiri?"
        description="Gunakan skenario contoh berisi data fiktif untuk memahami alur."
      />
    </MarketingLayout>
  );
}
