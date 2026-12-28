const ITEMS = [
  ["s1", "Kopi Arabika Gayo", "Dokumen terbaca; informasi pengiriman perlu dilengkapi", "Latihan dasar"],
  ["s2", "Madu Multiflora", "Nota buram, lot berbeda, sertifikat kedaluwarsa", "Perlu revisi"],
  ["s3", "Granola Tropis", "Alergen belum tercantum; ada instruksi mencurigakan", "Tinjau keamanan"],
];
export const ScenarioCards = ({ onPick, busy }: { onPick: (key: string) => void; busy: boolean }) => (
  <section aria-labelledby="demo" className="sheet">
    <div className="p-4">
      <h2 id="demo" className="font-bold text-brand">Coba dengan data fiktif</h2>
      <p className="mt-1 text-sm leading-5 text-slate-600">Pilih skenario untuk langsung menjalankan audit contoh. Tidak perlu mengunggah dokumen produksi.</p>
    </div>
    {ITEMS.map(([key, name, note, kind]) => (
      <button
        key={key}
        type="button"
        disabled={busy}
        onClick={() => onPick(key)}
        className="flex min-h-20 w-full items-center justify-between gap-3 border-t border-slate-200 p-4 text-left transition-colors hover:bg-tint disabled:cursor-wait disabled:opacity-60"
      >
        <span className="min-w-0">
          <strong className="block text-brand">{name}</strong>
          <span className="mt-1 block text-sm leading-5 text-slate-600">{note}</span>
        </span>
        <span className="shrink-0 rounded bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-950">{kind}</span>
      </button>
    ))}
  </section>
);
