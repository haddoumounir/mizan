import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A small, self-contained server for the Docker image.
  output: "standalone",
  outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
  transpilePackages: ["@workspace/app", "@workspace/ui"],
};

export default nextConfig;
