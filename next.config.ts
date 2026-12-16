import type { NextConfig } from "next";

const config: NextConfig = {
  // Docker builds use the minimal server; local Windows builds keep their usual output.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  turbopack: { root: process.cwd() },
  outputFileTracingRoot: process.cwd(),
  // Keep the dev-only Next.js badge off the sidebar footer.
  devIndicators: { position: "bottom-right" },
};

export default config;
