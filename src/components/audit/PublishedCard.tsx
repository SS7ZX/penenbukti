"use client";
import Link from "next/link";
import Image from "next/image";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
const EMAIL: Record<string, string> = { SENT: "Email terkirim ke pembeli", FALLBACK_TELEGRAM: "Email belum terkirim, draf dikirim ke Telegram", PREVIEW_LOGGED: "Email belum terkirim, kirim link secara manual", SKIPPED: "Email belum diproses" };
export function PublishedCard({ code, email }: { id?: string; code: string; email: string }) {
  const [qr, setQr] = useState(""), [copied, setCopied] = useState(false);
  useEffect(() => { QRCode.toDataURL(`${location.origin}/verify/${code}`, { width: 320, margin: 2 }).then(setQr); }, [code]);
  return (<section className="sheet flex flex-wrap items-center gap-5 p-5">
    {qr && <Image src={qr} alt={`QR verifikasi paspor ${code}`} width={144} height={144} unoptimized />}
    <div className="space-y-3"><p className="font-mono text-lg font-bold">{code}</p><p className="text-sm">{EMAIL[email] ?? "Status email belum tersedia"}</p>
      <div className="flex flex-wrap gap-2"><a className="btn" href={`/api/verify/${encodeURIComponent(code)}/pdf`}>Unduh PDF Paspor</a><Link className="btn-alt" href={`/verify/${code}`}>Buka halaman verifikasi</Link><button className="btn-alt" onClick={() => navigator.clipboard.writeText(`${location.origin}/verify/${code}`).then(() => setCopied(true))}>{copied ? "Link tersalin" : "Salin link"}</button></div></div>
  </section>);
}
