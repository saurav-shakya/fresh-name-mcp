"use client";
import { Analytics } from "@vercel/analytics/next";

/** Counts page visits without cookies. The private panel is left out. */
export function Visits() {
  return <Analytics beforeSend={(event) => (new URL(event.url).pathname.startsWith("/admin") ? null : event)} />;
}
