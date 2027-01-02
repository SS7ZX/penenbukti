export type HttpMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

/** Build fetch RequestInit options with safe defaults for JSON and FormData requests. */
export function buildRequestInit(body?: object | FormData, method?: HttpMethod): RequestInit {
  if (body === undefined) {
    return method && method !== "GET"
      ? { method, cache: "no-store" }
      : { cache: "no-store" };
  }
  const isForm = body instanceof FormData;
  return {
    method: method ?? "POST",
    body: isForm ? body : JSON.stringify(body),
    headers: isForm ? undefined : { "Content-Type": "application/json" },
  };
}
