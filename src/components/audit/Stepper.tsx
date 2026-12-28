const STEPS = ["Dokumen masuk", "Diperiksa AI dan aturan", "Disetujui manusia", "Paspor terbit"];
const AT: Record<string, number> = { DRAFT: 0, INGESTING: 1, FAILED_SYSTEM: 1, BLOCKED_NEEDS_CLARIFICATION: 1, READY_FOR_APPROVAL: 2, PUBLISHED: 4, SAMPLE_ORDERED: 4 };
export const Stepper = ({ status }: { status: string }) => (
  <ol aria-label="Tahapan batch" className="grid grid-cols-4 gap-2 text-xs sm:text-sm">
    {STEPS.map((s, i) => {
      const current = AT[status] === i;
      const failed = status === "FAILED_SYSTEM" && current;
      return (
        <li
          key={s}
          aria-current={current ? "step" : undefined}
          className={`border-t-4 pt-2 ${failed ? "border-crit font-bold text-crit" : i < AT[status] ? "border-ok" : current ? "border-warn font-bold" : "border-slate-300 text-slate-600"}`}
        >
          {s}
          {failed && <span className="block text-xs">Gagal diproses</span>}
          {i < AT[status] && <span className="sr-only"> (selesai)</span>}
        </li>
      );
    })}
  </ol>
);
