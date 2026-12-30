"use client";
import { useState, useSyncExternalStore } from "react";
import { api } from "../api";

interface SavedOrder {
  order_id: string;
  redirect_url: string;
  gross_amount: number;
  lookup_token: string;
}

interface OrderStatus {
  order_id: string;
  payment_status: string;
  fulfillment_status: string;
  tracking_number: string | null;
  paid_at: string | null;
  quantity_packs: number;
  gross_amount: number;
}

const PAYMENT_LABELS: Record<string, string> = {
  PENDING: "Menunggu pembayaran",
  PAID: "Pembayaran terkonfirmasi",
  FAILED: "Pembayaran gagal",
  EXPIRED: "Kedaluwarsa",
};

const FULFILLMENT_LABELS: Record<string, string> = {
  UNFULFILLED: "Belum diproses",
  PREPARING: "Sedang disiapkan",
  SHIPPED: "Dikirim",
  DELIVERED: "Diterima",
};

function readRawOrder(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSavedOrder(key: string, order: SavedOrder | null): void {
  try {
    if (order) {
      window.sessionStorage.setItem(key, JSON.stringify(order));
    } else {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors in strict private/incognito browsing modes.
  }
}

function parseSavedOrder(raw: string | null): SavedOrder | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SavedOrder>;
    if (
      typeof parsed?.order_id === "string" &&
      typeof parsed?.redirect_url === "string" &&
      /^https?:\/\//i.test(parsed.redirect_url) &&
      typeof parsed?.gross_amount === "number" &&
      typeof parsed?.lookup_token === "string" &&
      parsed.lookup_token.length > 0
    ) {
      return {
        order_id: parsed.order_id,
        redirect_url: parsed.redirect_url,
        gross_amount: parsed.gross_amount,
        lookup_token: parsed.lookup_token,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function subscribeStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

export function SampleOrderButton({ code, onRefresh }: { code: string; onRefresh: () => void }) {
  const storageKey = `pb_order_${code}`;
  const rawSaved = useSyncExternalStore(subscribeStorage, () => readRawOrder(storageKey), () => null);
  const [override, setOverride] = useState<{ code: string; order: SavedOrder | null } | null>(null);
  const [status, setStatus] = useState<OrderStatus | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const saved = override && override.code === code ? override.order : parseSavedOrder(rawSaved);

  const checkStatus = async (order: SavedOrder) => {
    setBusy(true);
    setError("");
    try {
      const qs = new URLSearchParams({ order_id: order.order_id, token: order.lookup_token });
      const latest = await api<OrderStatus>(`/api/orders/status?${qs.toString()}`);
      setStatus(latest);
      onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const resetOrder = () => {
    writeSavedOrder(storageKey, null);
    setOverride({ code, order: null });
    setStatus(null);
    setError("");
  };

  if (saved) {
    const safeUrl = /^https?:\/\//i.test(saved.redirect_url) ? saved.redirect_url : "";
    return (
      <div className="panel space-y-3">
        <div className="space-y-1 text-sm">
          <p className="font-semibold text-brand">Pesanan sampel dibuat</p>
          <p className="text-slate-600">
            ID Pesanan: <span className="font-mono">{saved.order_id}</span> · Total:{" "}
            <strong>Rp {saved.gross_amount.toLocaleString("id-ID")}</strong>
          </p>
        </div>
        {status && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm space-y-1" aria-live="polite">
            <p>
              Pembayaran:{" "}
              <strong>{PAYMENT_LABELS[status.payment_status] ?? status.payment_status}</strong>{" "}
              <span className="font-mono text-xs text-slate-500">({status.payment_status})</span>
            </p>
            <p>
              Pengiriman:{" "}
              <strong>{FULFILLMENT_LABELS[status.fulfillment_status] ?? status.fulfillment_status}</strong>{" "}
              <span className="font-mono text-xs text-slate-500">({status.fulfillment_status})</span>
            </p>
            {status.tracking_number && (
              <p>
                Nomor resi: <strong className="font-mono">{status.tracking_number}</strong>
              </p>
            )}
          </div>
        )}
        {error && <p role="alert" className="text-sm text-crit">{error}</p>}
        <div className="flex flex-wrap gap-2">
          {safeUrl && (
            <a className="btn block w-full sm:inline-block sm:w-auto" href={safeUrl} target="_blank" rel="noreferrer">
              Bayar dengan QRIS atau VA (Sandbox)
            </a>
          )}
          <button
            type="button"
            className="btn-alt w-full sm:w-auto"
            disabled={busy}
            onClick={() => void checkStatus(saved)}
          >
            {busy ? "Memeriksa status..." : "Perbarui status"}
          </button>
          <button type="button" className="btn-alt w-full sm:w-auto" disabled={busy} onClick={resetOrder}>
            Buat pesanan baru
          </button>
        </div>
      </div>
    );
  }

  return (
    <details className="panel">
      <summary className="font-semibold text-brand">Pesan sampel (Rp 75.000 per paket)</summary>
      <form
        className="mt-3 space-y-2"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          const f = Object.fromEntries(new FormData(e.currentTarget));
          try {
            const r = await api<SavedOrder>("/api/orders/create", {
              ...f,
              quantity_packs: Number(f.quantity_packs),
              public_code: code,
            });
            const next: SavedOrder = {
              order_id: r.order_id,
              redirect_url: r.redirect_url,
              gross_amount: r.gross_amount,
              lookup_token: r.lookup_token,
            };
            writeSavedOrder(storageKey, next);
            setOverride({ code, order: next });
            setStatus(null);
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {[
          ["buyer_name", "Nama", "text"],
          ["buyer_company", "Perusahaan", "text"],
          ["buyer_email", "Email", "email"],
          ["quantity_packs", "Jumlah paket", "number"],
        ].map(([n, l, t]) => (
          <label key={n} className="block text-sm">
            {l}
            <input
              required
              name={n}
              type={t}
              min={t === "number" ? 1 : undefined}
              max={t === "number" ? 100 : undefined}
              inputMode={t === "email" ? "email" : undefined}
              autoComplete={n === "buyer_name" ? "name" : n === "buyer_company" ? "organization" : n === "buyer_email" ? "email" : undefined}
              defaultValue={t === "number" ? 1 : undefined}
              className="field"
            />
          </label>
        ))}
        {error && <p role="alert" className="text-crit">{error}</p>}
        <button className="btn" disabled={busy}>Lanjut ke pembayaran</button>
      </form>
    </details>
  );
}
