import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Compile the shared TS package from source — no build step for @form-filler/core.
  transpilePackages: ["@form-filler/core"],
};

export default nextConfig;
