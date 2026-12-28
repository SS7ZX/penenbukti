"use client";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/components/api";
import { IntegrityHashBadge } from "@/components/verify/IntegrityHashBadge";
import { PassportPublicCard, type PublicPayload } from "@/components/verify/PassportPublicCard";
import { SampleOrderButton } from "@/components/verify/SampleOrderButton";

type Data = { integrity_valid: boolean; passport: { canonical_payload: PublicPayload; payload_sha256: string }; recent_order_status: string | null };

export function VerifyView() {
  const { kode } = useParams<{ kode: string }>();
  const [d, setD] = useState<Data>(), [error, setError] = useState("");
  const load = useCallback(() => { api<Data>(`/api/verify/${encodeURIComponent(kode)}`).then(setD).catch((e: Error) => setError(e.message)); }, [kode]);
  useEffect(load, [load]);
  if (!d) return <p className="p-5" role="status">{error || "Memeriksa paspor"}</p>;
  return (<main className="mx-auto max-w-md space-y-4 p-4"><p className="text-lg font-extrabold text-brand">PanenBukti</p><IntegrityHashBadge valid={d.integrity_valid} hash={d.passport.payload_sha256} /><PassportPublicCard p={d.passport.canonical_payload} />
    {d.recent_order_status && <p className="text-sm">Status pesanan terakhir: {d.recent_order_status}</p>}
    {d.integrity_valid && <SampleOrderButton code={kode} onRefresh={load} />}</main>);
}
