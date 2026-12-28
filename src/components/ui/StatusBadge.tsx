const LABELS: Record<string, [string, string]> = {
  DRAFT: ["Draf", "bg-slate-200"], INGESTING: ["Sedang diaudit", "bg-tint text-brand"], BLOCKED_NEEDS_CLARIFICATION: ["Perlu klarifikasi", "bg-amber-100 text-amber-900"],
  READY_FOR_APPROVAL: ["Siap disetujui", "bg-emerald-100 text-emerald-900"], PUBLISHED: ["Terbit", "bg-brand text-white"], SAMPLE_ORDERED: ["Sampel dipesan", "bg-brand text-white"], FAILED_SYSTEM: ["Gagal diproses", "bg-red-100 text-red-900"],
};
export function StatusBadge({ status }: { status: string }) {
  const [label, tone] = LABELS[status] ?? [status, "bg-slate-200"];
  return <span className={`rounded px-2 py-1 text-xs font-semibold ${tone}`}>{label}</span>;
}
