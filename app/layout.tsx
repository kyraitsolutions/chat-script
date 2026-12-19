import type { Metadata, Viewport } from "next";
import { BASE_URL_API } from "@/constant/constant";
import "./globals.css";

export const metadata: Metadata = {
  title: "Chat",
  description: "Kyra chat widget",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        {/* Start the connections the chat needs right away: its settings and the font. */}
        <link rel="preconnect" href={BASE_URL_API} crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  );
}
