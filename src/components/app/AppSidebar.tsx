"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/components/api";
import { OrgSwitcher } from "@/components/auth/OrgSwitcher";
import { RoleBadge } from "@/components/app/RoleBadge";
import type { AuthContext } from "@/types/auth";

export function AppSidebar({ context }: { context: AuthContext }) {
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const links = context.isPlatformAdmin
    ? [{ href: "/admin", label: "Ringkasan platform" }]
    : context.activeMembership
      ? [
          { href: "/dashboard", label: "Dashboard" },
          { href: "/orders", label: "Pesanan" },
          ...(context.activeMembership.role === "org_owner" ? [
            { href: "/team", label: "Tim" },
            { href: "/settings", label: "Pengaturan" },
          ] : []),
        ]
      : [];

  async function logout() {
    setBusy(true);
    setError("");
    try {
      await api("/api/auth/logout", {});
      router.replace("/login");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Tidak dapat keluar.");
      setBusy(false);
    }
  }

  return (
    <aside className="border-b border-emerald-950/20 bg-[#12352e] text-white lg:min-h-screen lg:border-b-0 lg:border-r lg:border-emerald-950/30">
      <div className="flex flex-col gap-4 p-3 sm:p-4 lg:sticky lg:top-0 lg:max-h-screen lg:overflow-y-auto lg:p-5">
        <Link href={context.isPlatformAdmin ? "/admin" : "/dashboard"} className="flex items-center gap-2.5 px-1 text-xl font-extrabold tracking-tight">
          PanenBukti
        </Link>
        <div className="hidden min-w-0 rounded-xl border border-white/10 bg-white/[0.055] p-3 lg:block">
          <p className="truncate text-sm font-bold">{context.profile.full_name}</p>
          <p className="truncate text-xs text-emerald-100/80">{context.profile.email}</p>
          <div className="mt-2"><RoleBadge role={context.role} /></div>
        </div>
        {!context.isPlatformAdmin && (
          <div className="rounded-xl border border-white/10 bg-emerald-950/30 p-3">
            <p className="truncate text-sm font-bold">{context.organization?.name ?? "Belum ada organisasi aktif"}</p>
            <OrgSwitcher memberships={context.memberships} activeOrgId={context.profile.active_org_id} />
          </div>
        )}
        <nav aria-label="Navigasi utama" className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
          {links.map(({ href, label }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex min-h-11 shrink-0 items-center rounded-lg px-3 py-2 text-sm font-bold ${active ? "bg-white text-brand shadow-sm" : "text-emerald-50 hover:bg-white/10"}`}>{label}</Link>;
          })}
          {context.activeMembership && context.activeMembership.role !== "qa_approver" && <Link href="/scan" className="flex min-h-11 shrink-0 items-center rounded-lg px-3 py-2 text-sm font-bold text-emerald-50 hover:bg-white/10">Pra-audit</Link>}
        </nav>
        {context.organization?.status === "SUSPENDED" && <p role="alert" className="rounded-md bg-amber-100 p-3 text-sm font-semibold text-amber-950">Organisasi ditangguhkan. Hubungi admin platform untuk bantuan.</p>}
        {error && <p role="alert" className="text-sm text-amber-100">{error}</p>}
        <button type="button" className="flex min-h-11 shrink-0 items-center justify-center rounded-lg border border-white/20 px-3 text-sm font-bold text-white lg:hidden" onClick={logout} disabled={busy}>{busy ? "Keluar..." : "Keluar"}</button>
        <button type="button" className="mt-auto hidden min-h-11 w-full items-center justify-center rounded-lg border border-white/20 text-sm font-bold text-white transition hover:bg-white/10 lg:flex" onClick={logout} disabled={busy}>{busy ? "Keluar..." : "Keluar"}</button>
      </div>
    </aside>
  );
}