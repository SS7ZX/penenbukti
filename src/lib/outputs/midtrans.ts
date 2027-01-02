import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { requireEnv } from "../config/env";

export async function createSnapTransaction(orderId: string, amount: number, name: string, email: string) {
  const key = requireEnv("MIDTRANS_SERVER_KEY");
  const res = await fetch("https://app.sandbox.midtrans.com/snap/v1/transactions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: `Basic ${Buffer.from(`${key}:`).toString("base64")}` },
    body: JSON.stringify({ transaction_details: { order_id: orderId, gross_amount: amount }, customer_details: { first_name: name, email } }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error("Midtrans Sandbox menolak transaksi. Periksa server key.");
  return (await res.json()) as { token: string; redirect_url: string };
}

function midtransSignatureSecret(): string {
  const signatureSecret = process.env.MIDTRANS_SIGNATURE_SECRET_KEY?.trim();
  return signatureSecret || requireEnv("MIDTRANS_SERVER_KEY");
}

export function verifyMidtransSignature(orderId: string, statusCode: string, grossAmount: string, signatureKey: string): boolean {
  if (!/^[0-9a-f]{128}$/i.test(signatureKey)) return false;
  const expected = createHash("sha512").update(orderId + statusCode + grossAmount + midtransSignatureSecret()).digest();
  return timingSafeEqual(expected, Buffer.from(signatureKey, "hex"));
}

export function mapPaymentStatus(status: string, fraud?: string) {
  if (status === "settlement" || (status === "capture" && fraud !== "challenge")) return "PAID";
  if (status === "expire") return "EXPIRED";
  if (status === "deny" || status === "cancel") return "FAILED";
  return "PENDING";
}
