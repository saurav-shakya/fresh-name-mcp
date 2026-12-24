import type { Metadata, Viewport } from "next";
import { Visits } from "./visits";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fresh Name MCP",
  description: "Invents app names and checks if they are really free. Works inside Claude, ChatGPT and Cursor.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}<Visits /></body></html>;
}
