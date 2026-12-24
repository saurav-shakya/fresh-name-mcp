import assert from "node:assert/strict";
import { test, beforeEach } from "node:test";
import { generateNames, isAwkward, isSayable } from "../lib/generate.ts";
import { similarity, titleSimilarity } from "../lib/similar.ts";
import { checkDomain } from "../lib/domains.ts";
import { parsePlay } from "../lib/stores.ts";
import { checkName, findFresh, judge } from "../lib/report.ts";

const CHUNKS = ["cham", "bij", "volt", "glo", "mood", "zap", "chehr", "tik"];
const play = (t: string) => `<a class="x" href="/store/apps/details?id=com.a.b"><span class="DdYX5">${t}</span></a>`;
let title = "Unrelated Thing";
let down = false;
beforeEach(() => {
  title = "Unrelated Thing"; down = false;
  globalThis.fetch = (async (input: string) => {
    const url = String(input);
    if (down) throw new Error("offline");
    if (url.includes("iana.org")) return Response.json({ services: [[["com"], ["https://r.test/"]], [["app"], ["https://r.test/"]]] });
    if (url.includes("r.test")) return new Response("{}", { status: /taken|bijo/.test(url) ? 200 : /slow/.test(url) ? 429 : 404 });
    if (url.includes("cloudflare")) return Response.json({});
    if (url.includes("play.google")) return new Response(play(title));
    return Response.json({ results: [] });
  }) as typeof fetch;
});

test("generated names are sayable, clean, unique and repeatable", () => {
  const names = generateNames(CHUNKS, 60, 7);
  assert.equal(names.length, 60);
  assert.equal(new Set(names).size, 60);
  for (const n of names) assert.ok(isSayable(n) && !isAwkward(n), n);
  assert.deepEqual(names, generateNames(CHUNKS, 60, 7));
  assert.notDeepEqual(names, generateNames(CHUNKS, 60, 8));
  assert.throws(() => generateNames(["a", "1"], 5));
});

test("sound-alikes score high and unrelated names low", () => {
  assert.equal(similarity("Fonevala", "Phonewala"), 100);
  assert.ok(similarity("Chehro", "Chero") >= 80);
  assert.ok(similarity("Zaplo", "Moodbar") < 50);
  assert.ok(titleSimilarity("Zomo", "Zomo: Food Delivery") === 100);
});

test("domain status never turns an error into free", async () => {
  assert.equal((await checkDomain("taken.com")).status, "taken");
  assert.equal((await checkDomain("zzfree.com")).status, "likely_free");
  assert.equal((await checkDomain("slow.com")).status, "unknown");
  assert.equal((await checkDomain("name.nosuch")).status, "unknown");
});

test("play parser decodes titles", () => {
  assert.deepEqual(parsePlay(play("Tom &amp; Co")), [{ title: "Tom & Co", url: "https://play.google.com/store/apps/details?id=com.a.b" }]);
});

test("an empty Play Store search counts as checked", async () => {
  const mock = globalThis.fetch;
  globalThis.fetch = (async (u: string) => (String(u).includes("play.google") ? new Response("<div>No results for <b>Qwibo</b></div>") : mock(u))) as typeof fetch;
  const r = await checkName("Qwibo", ["com"], "in");
  assert.equal(r.stores[0].checked, true);
  assert.equal(r.risk, "low");
});

test("report flags same-name apps and failed checks", async () => {
  title = "Glozo - Battery";
  assert.equal((await checkName("Glozo", ["com"], "in")).risk, "high");
  down = true;
  const r = await checkName("Offlino", ["com"], "in");
  assert.equal(r.risk, "unknown");
  assert.ok(r.not_checked.includes("Google Play") && r.not_checked.includes("offlino.com"));
  assert.equal(judge("x", [], []).risk, "low");
});

test("findFresh returns only free, low-risk-first names", async () => {
  const out = await findFresh(CHUNKS, 5, ["com", "app"], "in", 3);
  assert.equal(out.names.length, 5);
  for (const n of out.names) assert.equal(n.domains[0].status, "likely_free");
});
