const LABELS: Record<string, [string, string]> = {
  DRAFT: ["Draf", "border-slate-200 bg-slate-100 text-slate-700"], INGESTING: ["Sedang diaudit", "border-emerald-200 bg-tint text-brand"], BLOCKED_NEEDS_CLARIFICATION: ["Perlu klarifikasi", "border-amber-200 bg-amber-50 text-amber-900"],
  READY_FOR_APPROVAL: ["Siap disetujui", "border-emerald-300 bg-emerald-50 text-emerald-900"], PUBLISHED: ["Terbit", "border-brand bg-brand text-white"], SAMPLE_ORDERED: ["Sampel dipesan", "border-brand bg-brand text-white"], FAILED_SYSTEM: ["Gagal diproses", "border-red-200 bg-red-50 text-red-900"],
};
export function StatusBadge({ status }: { status: string }) {
  const [label, tone] = LABELS[status] ?? [status, "bg-slate-200"];
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-bold ${tone}`}>{label}</span>;
}
