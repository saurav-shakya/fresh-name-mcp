const store = new Map<string, { until: number; value: unknown }>();

/** Small in-memory cache. Lives as long as one server instance does. */
export async function cached<T>(key: string, minutes: number, load: () => Promise<T>, keep: (v: T) => boolean): Promise<T> {
  const hit = store.get(key);
  if (hit && hit.until > Date.now()) return hit.value as T;
  const value = await load();
  if (keep(value)) {
    if (store.size > 5000) store.clear();
    store.set(key, { until: Date.now() + minutes * 60_000, value });
  }
  return value;
}

export async function mapLimit<T, R>(items: T[], limit: number, run: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await run(items[i]);
    }
  }));
  return out;
}

export function get(url: string, headers: Record<string, string> = {}, ms = 7000): Promise<Response> {
  return fetch(url, { headers, signal: AbortSignal.timeout(ms), cache: "no-store" });
}

const hits = new Map<string, { start: number; count: number }>();
export function overLimit(key: string, perMinute: number): boolean {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const h = hits.get(key);
  if (!h || now - h.start > 60_000) { hits.set(key, { start: now, count: 1 }); return false; }
  return ++h.count > perMinute;
}
export const clientIp = (req: Request) => req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
