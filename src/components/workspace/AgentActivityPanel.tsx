import type { Detail } from "../api";
export const AgentActivityPanel = ({ logs }: { logs: Detail["logs"] }) => (
  <section aria-labelledby="log" aria-live="polite" className="panel max-h-[80vh] overflow-y-auto"><h2 id="log" className="mb-3 font-bold">Jejak audit</h2>
    {logs.length === 0 && <p className="text-sm">Setiap langkah audit akan tercatat di sini beserta durasinya.</p>}
    <ol className="ml-1 border-l-2 border-slate-200">{logs.map((l) => { const bad = l.anomaly_flag || l.status === "ERROR"; return <li key={l.id} className="relative pb-4 pl-4 text-sm"><span aria-hidden className={`absolute -left-[7px] top-1.5 size-3 rounded-full ${bad ? "bg-crit" : "bg-ok"}`} /><p className={bad ? "font-semibold text-crit" : ""}>{l.summary}{bad && " (perlu perhatian)"}</p><p className="break-all font-mono text-xs text-slate-600">{l.tool_name} · {(l.duration_ms / 1000).toFixed(1)} dtk</p></li>; })}</ol>
  </section>
);
