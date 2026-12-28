import Link from "next/link";
export const Header = () => (
  <header className="border-b-4 border-warn bg-brand text-white"><div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3">
    <div className="min-w-0"><Link href="/" className="text-xl font-extrabold tracking-tight">PanenBukti</Link><p className="hidden text-xs text-emerald-100 sm:block">Pra-audit dokumen batch</p></div>
    <nav aria-label="Akun" className="flex shrink-0 items-center gap-2">
      <Link href="/login" className="rounded-md px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-950/50">Masuk</Link>
      <Link href="/register" className="rounded-md bg-white px-3 py-2 text-sm font-semibold text-brand hover:bg-emerald-50">Daftar</Link>
    </nav>
  </div></header>
);
