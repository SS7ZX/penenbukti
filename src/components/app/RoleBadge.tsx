import type { EffectiveRole } from "@/types/auth";

const LABELS: Record<EffectiveRole, string> = {
  org_owner: "Pemilik",
  qa_approver: "Penyetuju QA",
  operator: "Operator",
  super_admin: "Admin platform",
  sandbox_guest: "Tamu sandbox",
  public_buyer: "Pembeli",
};

export function RoleBadge({ role }: { role: EffectiveRole | null }) {
  if (!role) return <span className="rounded-full bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700">Tanpa peran aktif</span>;
  return <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-brand">{LABELS[role]}</span>;
}