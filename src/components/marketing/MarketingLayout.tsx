import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Leaf } from "lucide-react";
import { guidePages } from "./content";

function BrandMark({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link href="/" className={`inline-flex items-center gap-2.5 ${inverse ? "text-white" : "text-brand"}`}>
      <span className={`grid size-10 place-items-center rounded-xl text-white shadow-sm ${inverse ? "bg-white/10" : "bg-brand"}`} aria-hidden="true">
        <Leaf size={22} strokeWidth={2.2} />
      </span>
      <span className="leading-tight">
        <span className="block text-lg font-extrabold tracking-tight">PanenBukti</span>
        <span className={`hidden text-[11px] font-medium sm:block ${inverse ? "text-emerald-100" : "text-slate-600"}`}>Pra-audit dokumen batch</span>
      </span>
    </Link>
  );
}

export function MarketingLayout({ children, activeHref }: { children: ReactNode; activeHref?: string }) {
  return (
    <>
      <a href="#konten" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:text-brand">
        Lewati ke konten
      </a>
      <header className="sticky top-0 z-30 border-b border-emerald-950/10 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:gap-4 sm:px-6 lg:px-8">
          <BrandMark />
          <nav aria-label="Navigasi utama" className="hidden items-center gap-4 text-sm font-semibold text-slate-700 xl:flex">
            {guidePages.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={href === activeHref ? "page" : undefined}
                className={`rounded-md px-2 py-2 transition-colors ${href === activeHref ? "bg-tint text-brand" : "hover:text-brand"}`}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <Link href="/login" className="hidden min-h-11 items-center rounded-lg px-3 text-sm font-bold text-brand hover:bg-tint sm:inline-flex">Masuk</Link>
            <Link href="/scan#contoh" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand px-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-dark sm:px-4">
              <span className="sm:hidden">Coba</span><span className="hidden sm:inline">Coba pemeriksaan</span><ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <nav aria-label="Navigasi panduan" className="overflow-x-auto border-t border-slate-100 px-4 xl:hidden">
          <div className="mx-auto flex max-w-7xl items-center gap-5 py-2 text-sm font-semibold text-slate-700">
            {guidePages.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={href === activeHref ? "page" : undefined}
                className={`shrink-0 rounded-md py-1 ${href === activeHref ? "text-brand underline decoration-2 underline-offset-4" : "hover:text-brand"}`}
              >
                {label}
              </Link>
            ))}
          </div>
        </nav>
      </header>
      <main id="konten">{children}</main>
      <footer className="bg-[#102e28] px-4 py-9 text-white sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <BrandMark inverse />
            <p className="mt-4 max-w-lg text-xs leading-5 text-emerald-100">
              Alat bantu pra-audit internal untuk menata pemeriksaan dokumen batch. Bukan sertifikasi resmi atau jaminan keamanan pangan.
            </p>
          </div>
          <nav aria-label="Tautan footer" className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-emerald-50">
            {guidePages.map(({ href, label }) => <Link key={href} href={href} className="hover:underline">{label}</Link>)}
            <Link href="/scan#contoh" className="hover:underline">Skenario contoh</Link>
            <Link href="/register" className="hover:underline">Buat akun</Link>
          </nav>
        </div>
        <div className="mx-auto mt-7 max-w-7xl border-t border-white/15 pt-4 text-xs text-emerald-100">
          PanenBukti · Bantu periksa. Keputusan tetap milik manusia.
        </div>
      </footer>
    </>
  );
}

export function PageIntro({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <header className="max-w-3xl">
      <Link href="/" className="mb-5 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-brand underline underline-offset-4">
        <ArrowLeft size={16} aria-hidden="true" />Beranda
      </Link>
      <p className="text-sm font-bold uppercase tracking-wider text-emerald-800">{eyebrow}</p>
      <h1 className="mt-2 text-4xl font-extrabold leading-tight text-brand sm:text-5xl">{title}</h1>
      <p className="mt-5 text-lg leading-8 text-slate-700">{description}</p>
    </header>
  );
}

export function GuideCTA({
  title,
  description,
  primaryHref = "/scan#contoh",
  primaryLabel = "Coba skenario dengan data fiktif",
  secondaryHref = "/scan#unggah",
  secondaryLabel = "Mulai pemeriksaan",
}: {
  title: string;
  description: string;
  primaryHref?: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}) {
  return (
    <section className="bg-brand px-4 py-12 text-white sm:px-6 sm:py-14 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 md:flex-row md:items-center">
        <div className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-wider text-emerald-200">Langkah berikutnya</p>
          <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">{title}</h2>
          <p className="mt-3 leading-7 text-emerald-50">{description}</p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link href={primaryHref} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-white px-5 font-bold text-brand transition-colors hover:bg-emerald-50">
            {primaryLabel}<ArrowRight size={17} aria-hidden="true" />
          </Link>
          <Link href={secondaryHref} className="inline-flex min-h-12 items-center justify-center rounded-lg border border-white/60 px-5 font-bold text-white transition-colors hover:bg-white/10">
            {secondaryLabel}
          </Link>
        </div>
      </div>
    </section>
  );
}
