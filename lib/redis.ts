// Talks to Upstash Redis over HTTP. Works with the variables Vercel adds when you connect the store.
const url = () => process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token = () => process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

export const redisReady = () => Boolean(url() && token());

export async function redis<T = unknown>(commands: (string | number)[][]): Promise<T[]> {
  const res = await fetch(`${url()!.replace(/\/$/, "")}/pipeline`, {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(5000),
    headers: { authorization: `Bearer ${token()}`, "content-type": "application/json" },
    body: JSON.stringify(commands),
  });
  if (!res.ok) throw new Error(`Redis answered ${res.status}`);
  const out = (await res.json()) as { result?: T; error?: string }[];
  const failed = out.find((r) => r.error);
  if (failed) throw new Error(failed.error);
  return out.map((r) => r.result as T);
}
