import { checkDomains, type DomainResult } from "./domains.ts";
import { checkAppStore, checkPlay, type StoreResult } from "./stores.ts";
import { cleanChunks, generateNames, isAwkward } from "./generate.ts";
import { mapLimit } from "./net.ts";
import { checkHandles, type HandleReport } from "./social.ts";
import { normalise } from "./similar.ts";

export type Risk = "high" | "medium" | "low" | "unknown";
export type Report = {
  name: string; risk: Risk; reasons: string[]; domains: DomainResult[]; stores: StoreResult[]; handles?: HandleReport;
  not_checked: string[]; trademark_links: { register: string; url: string; note: string }[];
};

const TRADEMARKS = [
  { register: "India (IP India)", url: "https://tmrsearch.ipindia.gov.in/tmrpublicsearch/", note: "Search as Wordmark and as Phonetic, in class 9 (apps) and class 42 (software services)." },
  { register: "United States (USPTO)", url: "https://tmsearch.uspto.gov/", note: "Search the name and its sound-alikes." },
  { register: "Worldwide (WIPO)", url: "https://branddb.wipo.int/", note: "Covers many countries at once." },
];
export const DISCLAIMER = "First screen only, not legal clearance. Trademarks are not checked here. likely_free domains can still be reserved or premium priced, so confirm at a registrar.";

export function judge(name: string, domains: DomainResult[], stores: StoreResult[]): { risk: Risk; reasons: string[] } {
  const reasons: string[] = [];
  const top = stores.flatMap((s) => s.matches.map((m) => ({ ...m, store: s.store }))).sort((a, b) => b.similarity - a.similarity)[0];
  let risk: Risk = "low";
  if (top && top.similarity >= 90) { risk = "high"; reasons.push(`"${top.title}" on ${top.store} has the same or nearly the same name.`); }
  else if (top && top.similarity >= 75) { risk = "medium"; reasons.push(`"${top.title}" on ${top.store} looks or sounds close.`); }
  if (isAwkward(normalise(name))) { risk = "high"; reasons.push("Contains a rude word in a major language."); }
  const com = domains.find((d) => d.domain.endsWith(".com"));
  if (com?.status === "taken") { reasons.push(`${com.domain} is taken.`); if (risk === "low") risk = "medium"; }
  if (risk === "low" && stores.some((s) => !s.checked)) risk = "unknown";
  if (!reasons.length) reasons.push(risk === "unknown" ? "Some checks did not finish." : "No close match in the places checked.");
  return { risk, reasons };
}

export async function checkName(name: string, tlds: string[], country: string, withHandles = false): Promise<Report> {
  const [domains, play, apple, handles] = await Promise.all([checkDomains([normalise(name)], tlds), checkPlay(name, country), checkAppStore(name, country), withHandles ? checkHandles(name) : undefined]);
  const stores = [play, apple];
  const not_checked = ["Trademark registers", ...stores.filter((s) => !s.checked).map((s) => s.store), ...domains.filter((d) => d.status === "unknown").map((d) => d.domain),
    ...(handles ? [...handles.results.filter((h) => h.status === "unknown"), ...handles.check_yourself].map((h) => `${h.platform} handle`) : ["Social handles"])];
  return { name, ...judge(name, domains, stores), domains, stores, handles, not_checked, trademark_links: TRADEMARKS };
}

const ORDER: Record<Risk, number> = { low: 0, unknown: 1, medium: 2, high: 3 };

export async function findFresh(chunks: string[], limit: number, tlds: string[], country: string, seed?: number, maxLength = 8) {
  const ideas = generateNames(cleanChunks(chunks), 160, seed, maxLength);
  const want = Math.min(limit + 4, 14);
  const status: DomainResult[] = [];
  const free: string[] = [];
  // Most short .com names are taken, so check in batches until enough are free.
  for (let i = 0; i < ideas.length && free.length < want; i += 40) {
    const batch = ideas.slice(i, i + 40);
    const results = await checkDomains(batch, [tlds[0]]);
    status.push(...results);
    free.push(...batch.filter((_, j) => results[j].status === "likely_free"));
    if (results.every((r) => r.status === "unknown")) break;
  }
  const reports = await mapLimit(free.slice(0, want), 4, (n) => checkName(n, tlds, country));
  return {
    checked: status.length,
    taken: status.filter((s) => s.status === "taken").length,
    domain_unknown: status.filter((s) => s.status === "unknown").length,
    names: reports.sort((a, b) => ORDER[a.risk] - ORDER[b.risk]).filter((r) => r.risk !== "high").slice(0, limit)
      .map(({ trademark_links: _, ...r }) => r),
    trademark_links: TRADEMARKS,
  };
}
