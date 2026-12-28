export const IntegrityHashBadge = ({ valid, hash }: { valid: boolean; hash: string }) => (
  <div className={`rounded-lg border-2 p-4 ${valid ? "border-ok bg-emerald-50" : "border-crit bg-red-50"}`}><strong>{valid ? "Data utuh sejak diterbitkan" : "Peringatan: data tidak cocok dengan sidik digitalnya"}</strong><p className="mt-1 break-all font-mono text-xs">SHA-256 {hash}</p></div>
);
