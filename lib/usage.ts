import { createHmac } from "node:crypto";
import { redis, redisReady } from "./redis.ts";

export const TOOLS = ["find_fresh_names", "check_name", "check_domains", "check_handles", "compare_names", "generate_names", "website_check"];
export type Event = { kind: "call" | "connect" | "limited"; tool?: string; client: string; country: string; ok: boolean; ms: number; agent: string };
export type Recent = Event & { at: number };
export type Count = { label: string; count: number };
export type Usage = {
  days: { day: string; calls: number; people: number }[];
  before: number; calls: number; people: number; connects: number; errors: number; limited: number; averageMs: number | null;
  names: Count[]; sounds: Count[];
  tools: Count[]; clients: Count[]; countries: Count[]; hours: number[]; recent: Recent[];
};

const KEEP_SECONDS = 400 * 24 * 3600;
/** Searched words live for 30 days, apart from everything else: no caller, app, country or time of day. */
export const WORD_DAYS = 30;
const WORDS_PER_DAY = 500;
const IST = 5.5 * 3600_000;
export const dayOf = (ms: number) => new Date(ms + IST).toISOString().slice(0, 10);
const hourOf = (ms: number) => new Date(ms + IST).getUTCHours();

const CLIENTS: [RegExp, string][] = [
  [/claude[- ]?code/i, "Claude Code"], [/claude|anthropic/i, "Claude"], [/chatgpt|openai/i, "ChatGPT"], [/cursor/i, "Cursor"],
  [/visual studio code|vscode|copilot/i, "VS Code"], [/windsurf|codeium/i, "Windsurf"], [/gemini|google/i, "Gemini"],
  [/mcp-remote/i, "mcp-remote"], [/inspector/i, "MCP Inspector"], [/mozilla/i, "Browser"],
];
/** Callers can send any text, so only known apps become a label. */
export const clientLabel = (text: string) => CLIENTS.find(([re]) => re.test(text))?.[1] ?? "Other";

type Rpc = { method?: string; params?: { name?: unknown; arguments?: Record<string, unknown>; clientInfo?: { name?: unknown }; _meta?: Record<string, unknown> } };

export type Words = { names: string[]; sounds: string[] };
const clean = (list: unknown[]) => [...new Set(list.flatMap((v) => {
  const w = typeof v === "string" ? v.trim().toLowerCase().replace(/\s+/g, " ") : "";
  return /^[a-z0-9][a-z0-9 .-]{1,39}$/.test(w) ? [w] : [];
}))].slice(0, 30);

/** The words someone searched: names they checked, and the sound pieces their AI app sent for a new name. */
export function readWords(body: unknown): Words {
  const msg = (Array.isArray(body) ? body[0] : body) as Rpc | null;
  const a = msg?.method === "tools/call" ? msg.params?.arguments : undefined;
  const tool = String(msg?.params?.name ?? "");
  if (!a || typeof a !== "object" || !TOOLS.includes(tool)) return { names: [], sounds: [] };
  const list = (v: unknown) => (Array.isArray(v) ? v : []);
  return { names: clean([a.name, ...list(a.names)]), sounds: clean(list(a.chunks)) };
}

/** Reads what kind of MCP message this is. */
export function readRpc(body: unknown): { kind: "call" | "connect"; tool?: string; client: string } | null {
  const msg = (Array.isArray(body) ? body[0] : body) as Rpc | null;
  if (!msg || typeof msg !== "object") return null;
  const meta = Object.entries(msg.params?._meta ?? {}).find(([k]) => /clientInfo$/i.test(k))?.[1] as { name?: unknown } | undefined;
  const client = String(msg.params?.clientInfo?.name ?? meta?.name ?? "").slice(0, 60);
  if (msg.method === "initialize" || msg.method === "server/discover") return { kind: "connect", client };
  if (msg.method === "tools/call") {
    const tool = String(msg.params?.name ?? "");
    return { kind: "call", tool: TOOLS.includes(tool) ? tool : "unknown", client };
  }
  return null;
}

export function describe(req: Request, clientName = ""): Pick<Event, "client" | "country" | "agent"> {
  const agent = (req.headers.get("user-agent") ?? "").replace(/[^\x20-\x7e]/g, "").slice(0, 80);
  const country = req.headers.get("x-vercel-ip-country") ?? "";
  const named = clientLabel(clientName);
  return { client: named !== "Other" ? named : clientLabel(agent), country: /^[A-Z]{2}$/.test(country) ? country : "??", agent };
}

// One script call per event, so it costs one Redis command.
const SAVE = `
for i = 5, #ARGV do redis.call('HINCRBY', KEYS[1], ARGV[i], 1) end
redis.call('HINCRBY', KEYS[1], 'ms', ARGV[4])
redis.call('PFADD', KEYS[2], ARGV[2])
redis.call('LPUSH', KEYS[3], ARGV[3])
redis.call('LTRIM', KEYS[3], 0, 99)
redis.call('EXPIRE', KEYS[1], ARGV[1])
redis.call('EXPIRE', KEYS[2], ARGV[1])
redis.call('EXPIRE', KEYS[3], 2592000)
return 1`;

const SAVE_WORDS = `
for i = 3, #ARGV do redis.call('ZINCRBY', KEYS[1], 1, ARGV[i]) end
redis.call('ZREMRANGEBYRANK', KEYS[1], 0, -1 - tonumber(ARGV[2]))
redis.call('EXPIRE', KEYS[1], ARGV[1])
return 1`;
const saveWords = (key: string, words: string[]) => (words.length ? [["EVAL", SAVE_WORDS, 1, key, WORD_DAYS * 86400, WORDS_PER_DAY, ...words]] : []);

/** Saves one event. The address only feeds a one-way estimate of how many callers there were. */
export async function record(event: Event, ip: string, words: Words = { names: [], sounds: [] }, now = Date.now()): Promise<void> {
  if (!redisReady()) return;
  const day = dayOf(now);
  const secret = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN ?? "";
  const caller = createHmac("sha256", secret).update(`${ip}|${event.client}`).digest("hex").slice(0, 24);
  const fields = [`kind:${event.kind}`, `client:${event.client}`, `country:${event.country}`];
  if (event.kind === "call") {
    fields.push(`tool:${event.tool}`, `hour:${hourOf(now)}`);
    if (!event.ok) fields.push("errors");
  }
  const recent: Recent = { ...event, at: now };
  try {
    await redis([["EVAL", SAVE, 3, `use:day:${day}`, `use:people:${day}`, "use:recent", KEEP_SECONDS, caller, JSON.stringify(recent), event.kind === "call" ? Math.round(event.ms) : 0, ...fields],
      ...saveWords(`use:names:${day}`, words.names), ...saveWords(`use:sounds:${day}`, words.sounds)]);
  } catch (e) {
    console.error("usage not saved:", e instanceof Error ? e.message : e);
  }
}

export async function readUsage(range: number, now = Date.now()): Promise<Usage> {
  const days = Array.from({ length: range }, (_, i) => dayOf(now - (range - 1 - i) * 86400_000));
  const earlier = Array.from({ length: range }, (_, i) => dayOf(now - (range + i) * 86400_000));
  const wordDays = days.slice(-WORD_DAYS);
  const out = await redis<unknown>([
    ...days.map((d) => ["HGETALL", `use:day:${d}`]),
    ...days.map((d) => ["PFCOUNT", `use:people:${d}`]),
    ["PFCOUNT", ...days.map((d) => `use:people:${d}`)],
    ["LRANGE", "use:recent", 0, 39],
    ...earlier.map((d) => ["HGET", `use:day:${d}`, "kind:call"]),
    ...["names", "sounds"].flatMap((k) => wordDays.map((d) => ["ZREVRANGE", `use:${k}:${d}`, 0, -1, "WITHSCORES"])),
  ]);
  const wordsAt = range * 3 + 2;
  const words = (from: number): Count[] => {
    const sum = new Map<string, number>();
    for (const flat of out.slice(from, from + wordDays.length) as (string[] | null)[])
      for (let j = 0; flat && j < flat.length; j += 2) sum.set(flat[j], (sum.get(flat[j]) ?? 0) + Number(flat[j + 1]));
    return [...sum].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  };
  const total = new Map<string, number>();
  const perDay = days.map((day, i) => {
    const flat = (out[i] as string[] | null) ?? [];
    let calls = 0;
    for (let j = 0; j < flat.length; j += 2) {
      const n = Number(flat[j + 1]);
      total.set(flat[j], (total.get(flat[j]) ?? 0) + n);
      if (flat[j] === "kind:call") calls = n;
    }
    return { day, calls, people: Number(out[range + i] ?? 0) };
  });
  const group = (prefix: string): Count[] =>
    [...total].filter(([k]) => k.startsWith(prefix)).map(([k, count]) => ({ label: k.slice(prefix.length), count })).sort((a, b) => b.count - a.count);
  const get = (k: string) => total.get(k) ?? 0;
  const calls = get("kind:call");
  return {
    before: out.slice(range * 2 + 2, wordsAt).reduce<number>((sum, n) => sum + Number(n ?? 0), 0),
    days: perDay, calls, people: Number(out[range * 2] ?? 0), connects: get("kind:connect"), errors: get("errors"), limited: get("kind:limited"),
    averageMs: calls ? Math.round(get("ms") / calls) : null,
    names: words(wordsAt), sounds: words(wordsAt + wordDays.length),
    tools: group("tool:"), clients: group("client:"), countries: group("country:"),
    hours: Array.from({ length: 24 }, (_, h) => get(`hour:${h}`)),
    recent: ((out[range * 2 + 1] as string[] | null) ?? []).flatMap((s) => { try { return [JSON.parse(s) as Recent]; } catch { return []; } }),
  };
}
