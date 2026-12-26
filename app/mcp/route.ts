import { createMcpHandler } from "mcp-handler";
import { after } from "next/server";
import { z } from "zod";
import { checkDomains } from "../../lib/domains.ts";
import { webFollowUp } from "../../lib/followup.ts";
import { generateNames } from "../../lib/generate.ts";
import { clientIp, overLimit } from "../../lib/net.ts";
import { DISCLAIMER, checkName, findFresh } from "../../lib/report.ts";
import { checkManyHandles } from "../../lib/social.ts";
import { similarity } from "../../lib/similar.ts";
import { describe, readRpc, readWords, record } from "../../lib/usage.ts";

export const maxDuration = 60;

const chunks = z.array(z.string().max(12)).min(3).max(30)
  .describe("8-20 short sound pieces of 2-6 letters that you clip from words about the product's idea, feeling and action, in any language. Example for a battery app: cham, bij, volt, glo, mood, zap. Never use existing brand names.");
const tlds = z.array(z.string().toLowerCase().regex(/^[a-z]{2,20}$/)).min(1).max(5).default(["com", "app", "in"]).describe("Domain extensions without the dot. The first one must be free.");
const country = z.string().toLowerCase().regex(/^[a-z]{2}$/).default("in").describe("Two-letter store country, such as in or us.");
const label = z.string().trim().min(2).max(40).regex(/[a-z0-9]/i);
const readOnly = { readOnlyHint: true, openWorldHint: true };
const reply = (data: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(data) }] });

const handler = createMcpHandler((server) => {
  server.registerTool("find_fresh_names", {
    title: "Find fresh names",
    description: "Start here when someone needs a new name for an app, startup or product. Invents words, drops those whose first domain extension is taken, checks Google Play and the App Store for names that look or sound alike, and returns the safest ones with a risk level and what was not checked. The result lists web searches to run on your top names before recommending one.",
    inputSchema: z.object({ chunks, tlds, country, limit: z.number().int().min(1).max(10).default(8), max_length: z.number().int().min(5).max(12).default(8), seed: z.number().int().optional().describe("Change it to get a different batch.") }),
    annotations: readOnly,
  }, async (a) => {
    const found = await findFresh(a.chunks, a.limit, a.tlds, a.country, a.seed, a.max_length);
    return reply({ ...found, note: DISCLAIMER, web_follow_up: webFollowUp(found.names.map((n) => n.name), a.country) });
  });

  server.registerTool("check_name", {
    title: "Check one name",
    description: "Full check of one name the user already has: domains, Google Play, App Store, social handles, look-alike and sound-alike apps, a risk level, and direct links to the India, US and WIPO trademark searches. The result lists web searches to run for trademarks, Instagram and X, which this server cannot check.",
    inputSchema: z.object({ name: label, tlds, country }),
    annotations: readOnly,
  }, async (a) => reply({ ...(await checkName(a.name, a.tlds, a.country, true)), note: DISCLAIMER, web_follow_up: webFollowUp([a.name], a.country) }));

  server.registerTool("check_domains", {
    title: "Check domains",
    description: "Checks up to 20 names across extensions at the official registries. Returns taken, likely_free or unknown. Never report unknown as free.",
    inputSchema: z.object({ names: z.array(z.string().toLowerCase().regex(/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/)).min(1).max(20), tlds }),
    annotations: readOnly,
  }, async (a) => reply({ results: await checkDomains(a.names, a.tlds), note: DISCLAIMER }));

  server.registerTool("check_handles", {
    title: "Check social handles",
    description: "Checks whether up to 5 names are free as a handle on GitHub, YouTube, Telegram, Bluesky and npm. Instagram, X, TikTok and LinkedIn block automated checks, so it returns links for the user to open. Never report unknown as free. Good to run on the shortlist after find_fresh_names.",
    inputSchema: z.object({ names: z.array(label).min(1).max(5) }),
    annotations: readOnly,
  }, async (a) => reply({ results: await checkManyHandles(a.names), note: "likely_free handles can still be reserved or banned. Confirm by signing up." }));

  server.registerTool("generate_names", {
    title: "Generate names only",
    description: "Invents pronounceable words without checking them. Use find_fresh_names unless the user only wants raw ideas.",
    inputSchema: z.object({ chunks, count: z.number().int().min(5).max(200).default(40), max_length: z.number().int().min(5).max(12).default(8), seed: z.number().int().optional() }),
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async (a) => reply({ names: generateNames(a.chunks, a.count, a.seed, a.max_length), note: "Unchecked ideas." }));

  server.registerTool("compare_names", {
    title: "Compare names by look and sound",
    description: "Scores 0-100 how alike a name is to others, by spelling and by sound, including Hindi-English spellings such as ph/f, v/w, z/j and ee/i. 75 or more deserves a closer look.",
    inputSchema: z.object({ name: label, others: z.array(label).min(1).max(50) }),
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async (a) => reply({ name: a.name, scores: a.others.map((o) => ({ other: o, similarity: similarity(a.name, o) })).sort((x, y) => y.similarity - x.similarity) }));

  server.registerPrompt("name_my_app", {
    title: "Name my app",
    description: "Find fresh, checked names for an app or startup.",
    argsSchema: z.object({ what_it_does: z.string(), vibe: z.string().optional() }),
  }, ({ what_it_does, vibe }) => ({
    messages: [{ role: "user" as const, content: { type: "text" as const, text: `Find a fresh name for this product: ${what_it_does}. Vibe: ${vibe ?? "your choice"}. Clip 12-18 sound chunks from related words, call find_fresh_names, then show the best names in a table with where each comes from, domains, store matches, risk and what was not checked. Run the web_follow_up searches on your top names first, then recommend one and give the trademark search links.` } }],
  }));
}, {
  serverInfo: { name: "fresh-name-mcp", version: "0.5.0" },
  instructions: "Do not suggest names from memory: they are often taken. Use find_fresh_names, or check_name for a name the user already has. Both return web_follow_up: if you have web search, run those searches on your top names before recommending one, and report them as web findings, not as a trademark check. Always tell the user what was not checked, and that trademarks need a manual search. Searched names are saved for 30 days, without who searched them; say so if the user asks about privacy or the name is secret.",
});

async function tracked(req: Request) {
  const started = Date.now();
  const ip = clientIp(req);
  // AI apps call from shared addresses, so this stays generous.
  if (overLimit(`mcp:${ip}`, 240)) {
    after(() => record({ kind: "limited", ...describe(req), ok: false, ms: 0 }, ip));
    return new Response("Too many requests. Try again in a minute.", { status: 429, headers: { "retry-after": "60" } });
  }
  const body = req.method === "POST" ? await req.clone().json().catch(() => null) : null;
  const seen = readRpc(body);
  const res = await handler(req);
  if (seen) {
    const copy = res.clone();
    after(async () => {
      const text = await copy.text().catch(() => "");
      const ok = res.ok && !/"isError":true|"error":\{"code"/.test(text);
      await record({ kind: seen.kind, tool: seen.tool, ...describe(req, seen.client), ok, ms: Date.now() - started }, ip, ok ? readWords(body) : undefined);
    });
  }
  return res;
}
export { tracked as GET, tracked as POST, tracked as DELETE };
