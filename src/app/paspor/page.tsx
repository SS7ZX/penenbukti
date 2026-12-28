import type { Metadata } from "next";
import { Check, Fingerprint, LockKeyhole, ShieldCheck } from "lucide-react";
import { GuideCTA, MarketingLayout, PageIntro } from "@/components/marketing/MarketingLayout";
import { nonPublicPassportFields, publicPassportFields } from "@/components/marketing/content";
import { createMarketingMetadata } from "@/components/marketing/metadata";

export const metadata: Metadata = createMarketingMetadata(
  "/paspor",
  "Paspor Digital dan Halaman Verifikasi | PanenBukti",
  "Ketahui kapan paspor batch diterbitkan, informasi yang ditampilkan kepada pembeli, data yang tidak dicantumkan, serta cara membagikannya.",
);

export default function PasporPage() {
  return (
    <MarketingLayout activeHref="/paspor">
      <section className="bg-[#f3f8f5] px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <PageIntro
            eyebrow="Panduan paspor"
            title="Paspor digital membagikan ringkasan yang dapat diverifikasi"
            description="Paspor hanya diterbitkan setelah enam aturan lulus dan penanggung jawab mutu menyetujuinya. Paspor bukan sertifikasi resmi atau jaminan keamanan pangan."
          />
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            <article className="rounded-2xl border border-emerald-300 bg-white p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-emerald-950"><ShieldCheck size={21} aria-hidden="true" />Ditampilkan pada halaman verifikasi</h2>
              <ul className="mt-5 space-y-3 text-sm leading-6 text-slate-700">
                {publicPassportFields.map((field) => <li key={field} className="flex gap-2"><Check size={17} className="mt-0.5 shrink-0 text-emerald-700" aria-hidden="true" />{field}</li>)}
              </ul>
            </article>
            <article className="rounded-2xl border border-slate-300 bg-white p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900"><LockKeyhole size={21} aria-hidden="true" />Tidak dicantumkan pada paspor publik</h2>
              <ul className="mt-5 space-y-3 text-sm leading-6 text-slate-700">
                {nonPublicPassportFields.map((field) => <li key={field} className="flex gap-2"><Check size={17} className="mt-0.5 shrink-0 text-emerald-700" aria-hidden="true" />{field}</li>)}
              </ul>
              <p className="mt-5 border-t border-slate-200 pt-4 text-xs leading-5 text-slate-600">
                Daftar ini menjelaskan isi paspor publik, bukan kebijakan penyimpanan atau penghapusan data organisasi.
              </p>
            </article>
          </div>
        </div>
      </section>
      <section className="bg-white px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-5 md:grid-cols-2">
          <article className="rounded-2xl border border-slate-200 p-6">
            <h2 className="flex items-center gap-2 font-bold text-slate-900"><Fingerprint size={21} aria-hidden="true" />PDF, QR, dan tautan verifikasi</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">Setelah terbit, tim dapat mengunduh PDF, membuka halaman verifikasi publik, atau menyalin tautannya untuk dibagikan.</p>
          </article>
          <article className="rounded-2xl border border-slate-200 p-6">
            <h2 className="flex items-center gap-2 font-bold text-slate-900"><ShieldCheck size={21} aria-hidden="true" />Pemeriksaan integritas data</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">Halaman verifikasi menampilkan pemeriksaan sidik digital SHA-256 untuk mendeteksi perubahan pada payload paspor. Ini bukan bukti sertifikasi atau keaslian dokumen sumber.</p>
          </article>
        </div>
        <p className="mx-auto mt-5 max-w-7xl rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          Tinjau ringkasan yang akan dilihat pembeli sebelum menyetujui penerbitan. Pastikan informasi publik sesuai dan memang boleh dibagikan.
        </p>
      </section>
      <GuideCTA
        title="Pahami langkah persetujuan sebelum menerbitkan"
        description="Lihat alur audit dan peran penanggung jawab mutu dalam keputusan penerbitan."
        primaryHref="/alur"
        primaryLabel="Baca alur pemeriksaan"
        secondaryHref="/hasil"
        secondaryLabel="Pahami status batch"
      />
    </MarketingLayout>
  );
}
