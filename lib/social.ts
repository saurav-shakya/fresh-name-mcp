import { cached, get, mapLimit } from "./net.ts";
import { normalise } from "./similar.ts";

export type HandleStatus = "taken" | "likely_free" | "unknown";
export type HandleResult = { platform: string; url: string; status: HandleStatus };
export type HandleReport = { handle: string; results: HandleResult[]; check_yourself: { platform: string; url: string }[] };

const byCode = (code: number): HandleStatus => (code === 200 ? "taken" : code === 404 ? "likely_free" : "unknown");

const PLATFORMS: { platform: string; url: (h: string) => string; ask: (h: string) => Promise<HandleStatus> }[] = [
  { platform: "GitHub", url: (h) => `https://github.com/${h}`, ask: (h) => status(`https://github.com/${h}`) },
  { platform: "YouTube", url: (h) => `https://www.youtube.com/@${h}`, ask: (h) => status(`https://www.youtube.com/@${h}`) },
  { platform: "npm", url: (h) => `https://www.npmjs.com/package/${h}`, ask: (h) => status(`https://registry.npmjs.org/${h}`) },
  {
    platform: "Telegram", url: (h) => `https://t.me/${h}`,
    ask: async (h) => {
      const res = await get(`https://t.me/${h}`);
      if (!res.ok) return "unknown";
      const html = await res.text();
      // A used handle shows a profile title. A free one shows only the generic contact page.
      return html.includes("tgme_page_title") ? "taken" : html.includes("tgme_icon_user") ? "likely_free" : "unknown";
    },
  },
  {
    platform: "Bluesky", url: (h) => `https://bsky.app/profile/${h}.bsky.social`,
    ask: async (h) => {
      const res = await get(`https://public.api.bsky.app/xrpc/com.atproto.identity.resolveHandle?handle=${h}.bsky.social`);
      if (res.ok) return "taken";
      return res.status === 400 && (await res.text()).includes("Unable to resolve handle") ? "likely_free" : "unknown";
    },
  },
];

async function status(url: string): Promise<HandleStatus> {
  const res = await get(url);
  await res.body?.cancel();
  // A redirect to another site, such as a consent page, says nothing about the handle.
  if (res.url && new URL(res.url).hostname !== new URL(url).hostname) return "unknown";
  return byCode(res.status);
}

// These sites refuse automated lookups, so the person opens the link.
const MANUAL = [
  { platform: "Instagram", url: (h: string) => `https://www.instagram.com/${h}/` },
  { platform: "X", url: (h: string) => `https://x.com/${h}` },
  { platform: "TikTok", url: (h: string) => `https://www.tiktok.com/@${h}` },
  { platform: "LinkedIn", url: (h: string) => `https://www.linkedin.com/company/${h}` },
];

export async function checkHandles(name: string): Promise<HandleReport> {
  const handle = normalise(name);
  const results = await Promise.all(PLATFORMS.map((p) =>
    cached(`h:${p.platform}:${handle}`, 60, async () => {
      const found = await p.ask(handle).catch(() => "unknown" as const);
      return { platform: p.platform, url: p.url(handle), status: found };
    }, (r) => r.status !== "unknown")));
  return { handle, results, check_yourself: MANUAL.map((m) => ({ platform: m.platform, url: m.url(handle) })) };
}

export const checkManyHandles = (names: string[]) => mapLimit(names, 3, checkHandles);
