/** Tells the API who is asking, which it only believes together with the shared secret. */
export function visitorHeaders(headers: Headers): Record<string, string> {
  return {
    "x-client-ip": headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "",
    "x-proxy-secret": process.env.PROXY_SECRET ?? "",
  };
}
