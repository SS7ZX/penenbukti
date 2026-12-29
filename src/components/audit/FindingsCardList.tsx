import type { Finding } from "@/types/batch";
export function FindingsCardList({ findings, fixable }: { findings: Finding[]; fixable: boolean }) {
  const passed = findings.filter((f) => f.status === "PASS").length;
  return (<section aria-labelledby="checks" className="sheet">
    <div className="p-5"><p className="eyebrow">Ringkasan aturan</p><h2 id="checks" className="mt-1 text-xl font-extrabold text-brand">Lembar pemeriksaan: {passed} dari {findings.length} lulus</h2>
      <div aria-hidden className="mt-3 flex gap-1">{findings.map((f) => <span key={f.rule_code} className={`h-2 flex-1 rounded ${f.status === "PASS" ? "bg-ok" : "bg-crit"}`} />)}</div></div>
    <ol className="divide-y border-t">{findings.map((f) => <li key={f.rule_code} className={`flex gap-4 p-5 ${f.status === "PASS" ? "" : "bg-red-50"}`}>
      <span className={`stamp ${f.status === "PASS" ? "border-ok text-ok" : "border-crit text-crit"}`}>{f.status === "PASS" ? "Lulus" : f.status === "FAIL" ? "Gagal" : "Ditahan"}</span>
      <div><h3 className="font-bold">{f.rule_label}</h3><p className="text-sm">{f.message}</p>{f.status !== "PASS" && fixable && <a href="#klarifikasi" className="text-sm font-semibold text-brand underline">Perbaiki</a>}</div></li>)}</ol>
  </section>);
}
