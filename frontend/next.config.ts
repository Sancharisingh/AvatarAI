import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Keep Next's build tracing inside this repository, not a parent folder with unrelated lockfiles.
  outputFileTracingRoot: path.join(__dirname, ".."),
};

export default nextConfig;
