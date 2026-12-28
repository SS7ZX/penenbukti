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
    <aside className="border-b border-emerald-950 bg-brand text-white lg:min-h-screen lg:border-b-0 lg:border-r lg:border-emerald-950">
      <div className="flex flex-col gap-4 p-4 lg:sticky lg:top-0 lg:max-h-screen lg:overflow-y-auto lg:p-5">
        <Link href={context.isPlatformAdmin ? "/admin" : "/dashboard"} className="text-xl font-extrabold tracking-tight">PanenBukti</Link>
        <div className="min-w-0">
          <p className="truncate font-semibold">{context.profile.full_name}</p>
          <p className="truncate text-xs text-emerald-100">{context.profile.email}</p>
          <div className="mt-2"><RoleBadge role={context.role} /></div>
        </div>
        {!context.isPlatformAdmin && (
          <div className="rounded-lg bg-emerald-950/40 p-3">
            <p className="truncate text-sm font-semibold">{context.organization?.name ?? "Belum ada organisasi aktif"}</p>
            <OrgSwitcher memberships={context.memberships} activeOrgId={context.profile.active_org_id} />
          </div>
        )}
        <nav aria-label="Navigasi utama" className="flex gap-2 overflow-x-auto lg:flex-col">
          {links.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return <Link key={link.href} href={link.href} aria-current={active ? "page" : undefined} className={`shrink-0 rounded-md px-3 py-2 text-sm font-semibold ${active ? "bg-white text-brand" : "text-emerald-50 hover:bg-emerald-950/50"}`}>{link.label}</Link>;
          })}
          {context.activeMembership && context.activeMembership.role !== "qa_approver" && <Link href="/" className="shrink-0 rounded-md px-3 py-2 text-sm font-semibold text-emerald-50 hover:bg-emerald-950/50">Pra-audit</Link>}
        </nav>
        {context.organization?.status === "SUSPENDED" && <p role="alert" className="rounded-md bg-amber-100 p-3 text-sm font-semibold text-amber-950">Organisasi ditangguhkan. Hubungi admin platform untuk bantuan.</p>}
        {error && <p role="alert" className="text-sm text-amber-100">{error}</p>}
        <button type="button" className="btn-alt w-full !border-white !bg-transparent !text-white hover:!bg-emerald-950/50" onClick={logout} disabled={busy}>{busy ? "Keluar..." : "Keluar"}</button>
      </div>
    </aside>
  );
}