"use client";

import { useEffect, useState } from "react";
import { api } from "@/components/api";

interface OrderRow {
  id: string;
  order_id: string;
  buyer_name: string;
  buyer_company: string;
  buyer_email: string;
  quantity_packs: number;
  gross_amount: number;
  payment_status: string;
  fulfillment_status: "UNFULFILLED" | "PREPARING" | "SHIPPED" | "DELIVERED";
  tracking_number: string | null;
  public_code: string;
  created_at: string;
}

const STATUS_LABELS: Record<OrderRow["fulfillment_status"], string> = {
  UNFULFILLED: "Belum diproses",
  PREPARING: "Disiapkan",
  SHIPPED: "Dikirim",
  DELIVERED: "Terkirim",
};

const NEXT_STATUS: Partial<Record<OrderRow["fulfillment_status"], OrderRow["fulfillment_status"]>> = {
  UNFULFILLED: "PREPARING",
  PREPARING: "SHIPPED",
  SHIPPED: "DELIVERED",
};

export function OrdersManagementTable({ canUpdate }: { canUpdate: boolean }) {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [tracking, setTracking] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadOrders() {
    setLoading(true);
    try {
      setOrders(await api<OrderRow[]>("/api/orders"));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Pesanan tidak dapat dimuat.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    api<OrderRow[]>("/api/orders")
      .then((data) => { if (!cancelled) setOrders(data); })
      .catch((cause: unknown) => { if (!cancelled) setError(cause instanceof Error ? cause.message : "Pesanan tidak dapat dimuat."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  async function advance(order: OrderRow) {
    const nextStatus = NEXT_STATUS[order.fulfillment_status];
    if (!nextStatus) return;
    const trackingNumber = tracking[order.order_id] ?? order.tracking_number ?? "";
    setBusyId(order.order_id);
    setError("");
    setNotice("");
    try {
      await api(`/api/orders/${encodeURIComponent(order.order_id)}`, {
        fulfillment_status: nextStatus,
        tracking_number: trackingNumber || null,
      }, "PATCH");
      setNotice(`Status ${order.order_id} diperbarui menjadi ${STATUS_LABELS[nextStatus]}.`);
      await loadOrders();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Status pesanan tidak dapat diperbarui.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="panel">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-brand">Pesanan</h1>
          <p className="mt-1 text-sm text-slate-600">Daftar hanya menampilkan pesanan paspor organisasi aktif.</p>
        </div>
        <button type="button" className="btn-alt" onClick={() => void loadOrders()} disabled={loading}>Muat ulang</button>
      </div>
      {error && <p className="mt-4 rounded bg-red-50 p-3 text-sm text-crit" role="alert">{error}</p>}
      {notice && <p className="mt-4 rounded bg-emerald-50 p-3 text-sm text-emerald-900" role="status">{notice}</p>}
      {loading && <p className="mt-4 text-sm" role="status">Memuat pesanan...</p>}
      {!loading && !error && orders.length === 0 && <p className="mt-4 rounded bg-slate-50 p-4 text-sm">Belum ada pesanan untuk organisasi ini.</p>}
      {orders.length > 0 && (
        <div className="mt-4 space-y-3">
          {orders.map((order) => (
            <article key={order.id} className="rounded-lg border border-slate-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-bold text-brand">{order.buyer_company} · {order.buyer_name}</h2>
                  <p className="mt-1 text-sm text-slate-600">{order.order_id} · {order.buyer_email}</p>
                  <p className="text-sm text-slate-600">{order.quantity_packs} paket · Rp {order.gross_amount.toLocaleString("id-ID")} · paspor {order.public_code}</p>
                  <p className="text-xs text-slate-500">{new Date(order.created_at).toLocaleString("id-ID")}</p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="font-semibold">{order.payment_status === "PAID" ? "Pembayaran terkonfirmasi" : `Pembayaran: ${order.payment_status}`}</p>
                  <p className="mt-1 text-sm">{STATUS_LABELS[order.fulfillment_status]}</p>
                  {order.tracking_number && <p className="text-xs text-slate-600">Resi: {order.tracking_number}</p>}
                </div>
              </div>
              {canUpdate && order.payment_status === "PAID" && NEXT_STATUS[order.fulfillment_status] && (
                <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-slate-200 pt-3">
                  {NEXT_STATUS[order.fulfillment_status] === "SHIPPED" && (
                    <label className="min-w-56 flex-1 text-sm font-semibold">
                      Nomor resi
                      <input className="field" value={tracking[order.order_id] ?? order.tracking_number ?? ""} onChange={(event) => setTracking((current) => ({ ...current, [order.order_id]: event.target.value }))} maxLength={100} />
                    </label>
                  )}
                  <button className="btn" type="button" disabled={busyId === order.order_id || (NEXT_STATUS[order.fulfillment_status] === "SHIPPED" && !(tracking[order.order_id] ?? order.tracking_number)?.trim())} onClick={() => void advance(order)}>
                    {busyId === order.order_id ? "Menyimpan..." : `Tandai: ${STATUS_LABELS[NEXT_STATUS[order.fulfillment_status]!]}`}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
      {!canUpdate && <p className="mt-4 text-xs text-slate-600">Peran Anda memiliki akses baca-saja untuk pemenuhan pesanan.</p>}
    </section>
  );
}