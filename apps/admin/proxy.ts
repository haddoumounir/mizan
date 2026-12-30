import { forwardToApi } from "@workspace/app/lib/proxy";
import type { NextRequest } from "next/server";

export const proxy = (request: NextRequest) => forwardToApi(request);

export const config = { matcher: "/api/:path*" };
