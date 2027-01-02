import type { Detail } from "../api";

const STATUS_LABEL: Record<string, string> = {
  SUCCESS: "SUKSES",
  BLOCKED: "DITAHAN",
  ERROR: "GAGAL",
  WARNING: "PERINGATAN",
  RUNNING: "PROSES",
};

const formatMetadata = (metadata?: Record<string, unknown>): string => {
  if (!metadata) return "";
  return Object.entries(metadata)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([key, value]) => `${key}: ${typeof value === "object" ? JSON.stringify(value) : String(value)}`)
    .join(" · ");
};

export const AgentActivityPanel = ({ logs }: { logs: Detail["logs"] }) => (
  <section aria-labelledby="log" aria-live="polite" className="panel max-h-[80vh] overflow-y-auto"><h2 id="log" className="mb-3 font-bold">Jejak audit</h2>
    {logs.length === 0 && <p className="text-sm">Setiap langkah audit akan tercatat di sini beserta durasinya.</p>}
    <ol className="ml-1 border-l-2 border-slate-200">{logs.map((l) => {
      const bad = l.anomaly_flag || l.status === "ERROR";
      const statusLabel = STATUS_LABEL[l.status] ?? l.status;
      const metaText = formatMetadata(l.metadata);
      return (
        <li key={l.id} className="relative pb-4 pl-4 text-sm">
          <span aria-hidden className={`absolute -left-[7px] top-1.5 size-3 rounded-full ${bad ? "bg-crit" : "bg-ok"}`} />
          <p className={bad ? "font-semibold text-crit" : ""}>
            {l.summary}{" "}
            <span className={`ml-1 inline-block rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${bad ? "bg-red-50 text-crit" : "bg-tint text-ok"}`}>{statusLabel}</span>
          </p>
          <p className="break-all font-mono text-xs text-slate-600">{l.tool_name} · {(l.duration_ms / 1000).toFixed(1)} dtk</p>
          {metaText && <p className="mt-0.5 break-all font-mono text-[11px] text-slate-500">{metaText}</p>}
        </li>
      );
    })}</ol>
  </section>
);
