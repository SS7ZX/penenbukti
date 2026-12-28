"use client";
import { useState } from "react";
const SLOTS = [["receipt", "Nota bahan baku"], ["production_log", "Log produksi"], ["certificate", "Sertifikat pemasok"]] as const;
export function UploadDropzone({ onSubmit, busy }: { onSubmit: (data: FormData) => void; busy: boolean }) {
  const [files, setFiles] = useState<Record<string, File>>({});
  const [error, setError] = useState("");
  const pick = (slot: string, file?: File) => {
    if (!file) return;
    if (!file.size || file.size > 5 * 1024 * 1024 || !/\.(pdf|jpe?g|png|webp)$/i.test(file.name)) {
      setFiles((current) => {
        const next = { ...current };
        delete next[slot];
        return next;
      });
      setError(`${file.name} tidak dapat digunakan. Pastikan berkas tidak kosong, memakai PDF, JPG, PNG, atau WebP, dan berukuran maksimal 5 MB.`);
      return;
    }
    setError("");
    setFiles((current) => ({ ...current, [slot]: file }));
  };
  const remove = (slot: string) => {
    setFiles((current) => {
      const next = { ...current };
      delete next[slot];
      return next;
    });
    setError("");
  };
  const count = Object.keys(files).length;
  return (
    <form
      className="panel space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        for (const [slot, file] of Object.entries(files)) data.set(slot, file);
        onSubmit(data);
      }}
    >
      <div>
        <h2 className="text-lg font-bold text-brand">Pilih berkas untuk setiap jenis dokumen</h2>
        <p id="upload-requirements" className="mt-1 text-sm leading-6 text-slate-600">PDF, JPG, PNG, atau WebP · Maksimal 5 MB per berkas</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {SLOTS.map(([slot, label]) => (
          <div key={slot} className="space-y-2">
            <label
              onDragOver={(event) => { if (!busy) event.preventDefault(); }}
              onDrop={(event) => { event.preventDefault(); if (!busy) pick(slot, event.dataTransfer.files[0]); }}
              className={`block rounded-lg border-2 border-dashed p-4 focus-within:outline-3 focus-within:outline-warn ${busy ? "cursor-wait opacity-60" : "cursor-pointer"} ${files[slot] ? "border-ok bg-emerald-50" : "border-slate-400 hover:bg-tint"}`}
            >
              <strong className="block">{label}</strong>
              <span className="mt-1 block break-all text-sm">{files[slot]?.name ?? "Pilih atau seret berkas ke sini"}</span>
              <span className="mt-2 block text-xs font-semibold text-brand">{files[slot] ? "Pilih berkas lain" : "Pilih berkas"}</span>
              <input
                type="file"
                className="sr-only"
                disabled={busy}
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                aria-label={`Pilih ${label.toLowerCase()}`}
                aria-describedby="upload-requirements"
                onChange={(event) => {
                  pick(slot, event.currentTarget.files?.[0]);
                  event.currentTarget.value = "";
                }}
              />
            </label>
            {files[slot] && (
              <button type="button" className="min-h-9 text-sm font-semibold text-slate-700 underline underline-offset-4" disabled={busy} onClick={() => remove(slot)}>
                Hapus berkas {label.toLowerCase()}
              </button>
            )}
          </div>
        ))}
      </div>
      {error && <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm font-semibold text-crit">{error}</p>}
      <p className="text-sm font-semibold text-slate-700" role="status" aria-live="polite">{count} dari 3 jenis dokumen dipilih</p>
      <p className="text-sm leading-6 text-slate-700">Email pembeli dan cara penyimpanan diperlukan agar aturan kelengkapan lulus. Anda dapat mengisinya sekarang atau saat klarifikasi.</p>
      <details className="text-sm">
        <summary className="font-semibold">Tambahkan informasi batch sekarang (opsional saat membuat draf)</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {[["product_name", "Nama produk"], ["producer_name", "Nama produsen"], ["buyer_email", "Email pembeli"], ["storage_instructions", "Cara penyimpanan"]].map(([name, label]) => (
            <label key={name}>{label}<input name={name} type={name === "buyer_email" ? "email" : "text"} className="field" disabled={busy} /></label>
          ))}
        </div>
        <p className="mt-2 text-xs leading-5 text-slate-600">Nama produk dan produsen membantu mengenali batch. Email pembeli dan cara penyimpanan dapat dilengkapi atau diklarifikasi dari halaman batch.</p>
      </details>
      <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs leading-5 text-amber-950">Cara penyimpanan akan tampil pada paspor publik jika batch diterbitkan; email pembeli tidak dicantumkan. Pastikan informasi penyimpanan memang boleh dibagikan.</p>
      <div className="space-y-2">
        <button className="btn w-full sm:w-auto" disabled={busy || count < 3}>
          {count < 3 ? `Pilih ${3 - count} dokumen lagi` : "Unggah dan buat batch"}
        </button>
        <p className="text-xs leading-5 text-slate-600">Setelah batch dibuat, mulai audit dari halaman batch yang terbuka berikutnya.</p>
      </div>
    </form>
  );
}
