import { type NextRequest, NextResponse } from "next/server";
import { visitorHeaders } from "@/lib/visitor";

/** Serves the API from this site's own address, which keeps the login cookie first-party. */
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  for (const [name, value] of Object.entries(visitorHeaders(request.headers))) {
    headers.set(name, value);
  }
  const { pathname, search } = request.nextUrl;
  return NextResponse.rewrite(new URL(pathname + search, process.env.API_URL), {
    request: { headers },
  });
}

export const config = { matcher: "/api/:path*" };
