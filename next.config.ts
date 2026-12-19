import type { NextConfig } from "next";

/**
 * The chat app runs inside an iframe on customers' websites, and the loader
 * (/widget/chatbot-script.js) is loaded by every page of those websites.
 */
const nextConfig: NextConfig = {
  reactStrictMode: false,
  // The app runs inside a small iframe on other websites: Next's dev badge would cover the launcher.
  devIndicators: false,
  poweredByHeader: false,
  compress: true,
  productionBrowserSourceMaps: false,
  compiler: {
    // Keep customers' browser consoles clean; real problems (errors, warnings) still show.
    removeConsole: process.env.NODE_ENV === "production" ? { exclude: ["error", "warn"] } : false,
  },
  async headers() {
    return [
      {
        // Loader: browsers re-check it every 5 minutes, the CDN serves it from cache in between,
        // so a release reaches every website within minutes without each page view hitting the server.
        source: "/widget/chatbot-script.js",
        headers: [
          { key: "Cache-Control", value: "public, max-age=300, stale-while-revalidate=86400" },
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
      {
        // The chat page must be embeddable on any website (never send X-Frame-Options here).
        source: "/((?!_next/static|widget/).*)",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors *" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
