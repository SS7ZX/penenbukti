import "server-only";

import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getSandboxSessionSecret } from "../config/env";

export const SANDBOX_COOKIE_NAME = "pb_sandbox_sid";
const COOKIE_TTL_SECONDS = 60 * 60 * 24 * 7;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function sign(sessionId: string): string {
  return createHmac("sha256", getSandboxSessionSecret()).update(sessionId).digest("hex");
}

function parseVerifiedCookie(value: string | undefined): string | null {
  if (!value) return null;
  const separator = value.lastIndexOf(".");
  if (separator <= 0) return null;
  const sessionId = value.slice(0, separator);
  const suppliedSignature = value.slice(separator + 1);
  if (!UUID_PATTERN.test(sessionId) || !/^[0-9a-f]{64}$/i.test(suppliedSignature)) return null;

  const expected = Buffer.from(sign(sessionId), "hex");
  const supplied = Buffer.from(suppliedSignature, "hex");
  return expected.length === supplied.length && timingSafeEqual(expected, supplied) ? sessionId : null;
}

export async function readVerifiedSandboxSessionId(): Promise<string | null> {
  const cookieStore = await cookies();
  return parseVerifiedCookie(cookieStore.get(SANDBOX_COOKIE_NAME)?.value);
}

export async function getOrCreateSandboxSessionId(): Promise<string> {
  const cookieStore = await cookies();
  const existing = parseVerifiedCookie(cookieStore.get(SANDBOX_COOKIE_NAME)?.value);
  if (existing) return existing;

  const sessionId = randomUUID();
  cookieStore.set(SANDBOX_COOKIE_NAME, `${sessionId}.${sign(sessionId)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_TTL_SECONDS,
  });
  return sessionId;
}