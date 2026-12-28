import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { canonicalize } from "./canonical-json";

export const sha256 = (payload: unknown): string => createHash("sha256").update(canonicalize(payload), "utf8").digest("hex");

export function verifySha256(payload: unknown, expectedHex: string): boolean {
  if (!/^[0-9a-f]{64}$/i.test(expectedHex)) return false;
  return timingSafeEqual(Buffer.from(sha256(payload), "hex"), Buffer.from(expectedHex, "hex"));
}
