export const SecurityAlertBanner = ({ snippets, acknowledged }: { snippets: string[]; acknowledged: boolean }) => (
  <div role="alert" className="rounded-lg border-2 border-crit bg-red-50 p-4 text-sm"><strong className="text-crit">{acknowledged ? "Instruksi tersembunyi sudah dinetralkan" : "Instruksi tersembunyi ditemukan dan dikarantina"}</strong>{snippets.map((s) => <p key={s} className="mt-1 font-mono">{s}</p>)}</div>
);
