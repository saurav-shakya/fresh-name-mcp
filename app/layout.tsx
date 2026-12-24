import type { Metadata, Viewport } from "next";
import { Visits } from "./visits";
import "@fontsource-variable/geist/wght.css";
import "@fontsource-variable/geist-mono/wght.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://fresh-name-mcp.vercel.app"),
  title: "Fresh Name: is that name really free?",
  description: "Check a name against domains, app stores and social handles, or let Claude, ChatGPT or Cursor find fresh ones for you.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#08090b" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}<Visits /></body></html>;
}
