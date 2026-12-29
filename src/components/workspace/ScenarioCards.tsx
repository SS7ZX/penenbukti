const ITEMS = [
  { key: "s1", name: "Kopi Arabika Gayo", note: "Dokumen terbaca; informasi pengiriman perlu dilengkapi", kind: "Latihan dasar" },
  { key: "s2", name: "Madu Multiflora", note: "Nota buram, lot berbeda, sertifikat kedaluwarsa", kind: "Perlu revisi" },
  { key: "s3", name: "Granola Tropis", note: "Alergen belum tercantum; ada instruksi mencurigakan", kind: "Tinjau keamanan" },
];
export const ScenarioCards = ({ onPick, busy }: { onPick: (key: string) => void; busy: boolean }) => (
  <section aria-labelledby="demo" className="sheet">
    <div className="p-5">
      <p className="eyebrow">Contoh interaktif</p>
      <h2 id="demo" className="mt-1 text-xl font-extrabold text-brand">Coba dengan data fiktif</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">Pilih skenario untuk langsung menjalankan audit contoh. Tidak perlu mengunggah dokumen produksi.</p>
    </div>
    {ITEMS.map(({ key, name, note, kind }) => (
      <button
        key={key}
        type="button"
        disabled={busy}
        onClick={() => onPick(key)}
        className="flex min-h-24 w-full items-center gap-3 border-t border-slate-200 p-5 text-left transition duration-200 hover:bg-tint disabled:cursor-wait disabled:opacity-60"
      >
        <span className="min-w-0 flex-1">
          <strong className="block text-brand">{name}</strong>
          <span className="mt-1 block text-sm leading-5 text-slate-600">{note}</span>
        </span>
        <span className="hidden shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-950 sm:inline">{kind}</span>
      </button>
    ))}
  </section>
);
