import "server-only";

const LOCAL_SITE_ORIGIN = "http://localhost:3000";

export function getPublicSiteOrigin(): string | null {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!configured) {
    return process.env.NODE_ENV === "production" ? null : LOCAL_SITE_ORIGIN;
  }

  let url: URL;
  try {
    url = new URL(configured);
  } catch {
    throw new Error("NEXT_PUBLIC_APP_URL harus berupa URL absolut, misalnya https://panenbukti.example.");
  }

  if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password) {
    throw new Error("NEXT_PUBLIC_APP_URL hanya boleh memakai HTTP(S) dan tidak boleh berisi kredensial.");
  }

  const isLocalHost = url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "::1";
  if (process.env.NODE_ENV === "production" && (url.protocol !== "https:" || isLocalHost)) {
    return null;
  }

  return url.origin;
}
