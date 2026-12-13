import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/cormorant-garamond/500-italic.css";
import "@fontsource/cormorant-garamond/600-italic.css";
import "@fontsource/cormorant-garamond/600.css";
import "./globals.css";
import { InstallApp } from "@/components/InstallApp";
import { ThemeBoot } from "@/components/journal/Lamp";

export const metadata: Metadata = {
  title: "Dear Life, — My Little Life Journal", manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Dear Life,", statusBarStyle: "default" },
  icons: { icon: [{ url: "/icons/favicon.ico?v=2", sizes: "16x16 32x32 48x48" }, { url: "/icons/icon-192.png?v=2", sizes: "192x192", type: "image/png" }], apple: "/icons/apple-touch-icon.png?v=2" },
};
export const viewport: Viewport = { themeColor: "#9E1B24", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body>{children}<ThemeBoot /><InstallApp /></body></html>);
}
