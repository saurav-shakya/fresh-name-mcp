import { cached, get } from "./net.ts";
import { titleSimilarity } from "./similar.ts";

export type AppMatch = { title: string; url: string; similarity: number };
export type StoreResult = { store: string; checked: boolean; matches: AppMatch[] };

const decode = (s: string) =>
  s.replace(/<[^>]+>/g, "").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").trim();

/** Reads app titles out of a Play Store search page. Google has no official search API. */
export function parsePlay(html: string): { title: string; url: string }[] {
  const apps = new Map<string, string>();
  for (const part of html.split('href="/store/apps/details?id=').slice(1)) {
    const id = part.match(/^[\w.]+/)?.[0];
    const title = part.match(/<span class="DdYX5"[^>]*>(.*?)<\/span>/)?.[1] ?? part.match(/<div class="vWM94c"[^>]*>(.*?)<\/div>/)?.[1];
    if (id && title && !apps.has(id)) apps.set(id, decode(title));
  }
  return [...apps].map(([id, title]) => ({ title, url: `https://play.google.com/store/apps/details?id=${id}` }));
}

function rank(name: string, apps: { title: string; url: string }[]): AppMatch[] {
  return apps.map((a) => ({ ...a, similarity: titleSimilarity(name, a.title) }))
    .filter((a) => a.similarity >= 60).sort((a, b) => b.similarity - a.similarity).slice(0, 5);
}

export async function checkPlay(name: string, country: string): Promise<StoreResult> {
  return cached(`p:${country}:${name.toLowerCase()}`, 360, async () => {
    try {
      const res = await get(`https://play.google.com/store/search?q=${encodeURIComponent(name)}&c=apps&hl=en&gl=${country}`, { "accept-language": "en", "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36" });
      const html = res.ok ? await res.text() : "";
      const apps = parsePlay(html);
      const empty = /couldn.{1,8}t find anything/i.test(html);
      return { store: "Google Play", checked: apps.length > 0 || empty, matches: rank(name, apps) };
    } catch {
      return { store: "Google Play", checked: false, matches: [] };
    }
  }, (r) => r.checked);
}

export async function checkAppStore(name: string, country: string): Promise<StoreResult> {
  return cached(`a:${country}:${name.toLowerCase()}`, 360, async () => {
    try {
      const res = await get(`https://itunes.apple.com/search?term=${encodeURIComponent(name)}&entity=software&limit=25&country=${country}`);
      if (!res.ok) return { store: "App Store", checked: false, matches: [] };
      const data = (await res.json()) as { results: { trackName: string; trackViewUrl: string }[] };
      return { store: "App Store", checked: true, matches: rank(name, data.results.map((r) => ({ title: r.trackName, url: r.trackViewUrl }))) };
    } catch {
      return { store: "App Store", checked: false, matches: [] };
    }
  }, (r) => r.checked);
}
