import "server-only";
import { randomBytes } from "node:crypto";

let localSandboxSecret: string | undefined;

export function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} belum dikonfigurasi di environment server.`);
  return value;
}
export const hasEnv = (name: string): boolean => Boolean(process.env[name]?.trim());
export const appUrl = (): string => process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "http://localhost:3000";

export function getSandboxSessionSecret(): string {
  const configured = process.env.SANDBOX_SESSION_SECRET?.trim();
  if (configured) {
    if (configured.length < 32) throw new Error("SANDBOX_SESSION_SECRET harus berisi minimal 32 karakter.");
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("SANDBOX_SESSION_SECRET wajib dikonfigurasi di production.");
  }
  localSandboxSecret ??= randomBytes(32).toString("hex");
  return localSandboxSecret;
}

export function getBooleanEnv(name: string, defaultValue: boolean): boolean {
  const value = process.env[name]?.trim();
  if (value === undefined || value === "") return defaultValue;
  if (value === "true") return true;
  if (value === "false") return false;
  throw new Error(`${name} harus bernilai 'true' atau 'false'.`);
}

export const demoModeEnabled = (): boolean => getBooleanEnv("DEMO_MODE_ENABLED", false);
export const demoAdminReadOnly = (): boolean => getBooleanEnv("DEMO_ADMIN_READONLY", true);
export const getDemoSeedPassword = (): string => requireEnv("DEMO_SEED_PASSWORD");
export const getIpHashSalt = (): string => process.env.APP_IP_HASH_SALT?.trim() || getSandboxSessionSecret();
