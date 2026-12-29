const STEPS = ["Dokumen masuk", "Diperiksa AI dan aturan", "Disetujui manusia", "Paspor terbit"];
const AT: Record<string, number> = { DRAFT: 0, INGESTING: 1, FAILED_SYSTEM: 1, BLOCKED_NEEDS_CLARIFICATION: 1, READY_FOR_APPROVAL: 2, PUBLISHED: 4, SAMPLE_ORDERED: 4 };
export const Stepper = ({ status }: { status: string }) => (
  <ol aria-label="Tahapan batch" className="grid grid-cols-2 gap-x-3 gap-y-4 rounded-2xl border border-slate-200 bg-white p-4 text-xs shadow-[var(--shadow-panel)] sm:grid-cols-4 sm:text-sm">
    {STEPS.map((s, i) => {
      const current = AT[status] === i;
      const failed = status === "FAILED_SYSTEM" && current;
      return (
        <li
          key={s}
          aria-current={current ? "step" : undefined}
          className={`relative border-t-4 pt-3 ${failed ? "border-crit font-bold text-crit" : i < AT[status] ? "border-ok text-slate-800" : current ? "border-warn font-bold text-amber-950" : "border-slate-200 text-slate-500"}`}
        >
          {s}
          {failed && <span className="block text-xs">Gagal diproses</span>}
          {i < AT[status] && <span className="sr-only"> (selesai)</span>}
        </li>
      );
    })}
  </ol>
);
