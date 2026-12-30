import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A small, self-contained server for the Docker image.
  output: "standalone",
  outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
  // Read from disk when a decision is printed, so Next.js cannot see that they are needed.
  outputFileTracingIncludes: { "/decisions/*/pdf": ["./assets/fonts/*.ttf"] },
  transpilePackages: ["@workspace/app", "@workspace/ui"],
};

export default nextConfig;
