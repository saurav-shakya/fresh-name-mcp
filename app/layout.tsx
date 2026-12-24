import type { Metadata, Viewport } from "next";
import { Visits } from "./visits";
import "@fontsource-variable/baloo-2/wght.css";
import "@fontsource/mukta/latin-400.css";
import "@fontsource/mukta/latin-600.css";
import "@fontsource/mukta/latin-700.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://fresh-name-mcp.vercel.app"),
  title: "Fresh Name: is that name really free?",
  description: "Check a name against domains, app stores and social handles, or let Claude, ChatGPT or Cursor find fresh ones for you.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#e9f1ee" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}<Visits /></body></html>;
}
