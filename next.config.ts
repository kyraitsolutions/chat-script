import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: false,
  // The app runs inside a small iframe on other websites: Next's dev badge would cover the launcher.
  devIndicators: false,
};

export default nextConfig;
