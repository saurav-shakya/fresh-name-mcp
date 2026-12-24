// Builds invented, pronounceable words from short sound chunks.
const ENDS = "o a i u oo mo zo lo vi ko ra ni ju bo za lu miko zu ri do".split(" ");
const STARTS = "mo zu ki lo pi vo ju bo ne ru ta".split(" ");
const OPENINGS = new Set("ch sh bh dh bl gl pl tr br cr".split(" "));
// Rude or unlucky in Hindi, English, Spanish, Portuguese or Indonesian.
const AVOID = "gand chut lund randi bhosd tatti hagg fuck shit anus puta puto caca culo merda bosta memek kontol jembut ngent bokep".split(" ");

export function isAwkward(word: string): boolean {
  return AVOID.some((bad) => word.includes(bad));
}

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const vowel = (c: string) => "aeiou".includes(c);

function join(a: string, b: string): string {
  const last = a[a.length - 1];
  if (last === b[0]) return a + b.slice(1);
  if (vowel(last) && vowel(b[0])) return a.slice(0, -1) + b;
  return a + b;
}

export function isSayable(w: string, maxLength = 8): boolean {
  if (w.length < 5 || w.length > maxLength) return false;
  if (/[^aeiou]{3}|[aeiou]{3}|(.)\1\1/.test(w)) return false;
  if (/[^aeiou]{2}$/.test(w)) return false;
  if (/^[^aeiou]{2}/.test(w) && !OPENINGS.has(w.slice(0, 2))) return false;
  return [...w].filter(vowel).length >= 2;
}

function quality(w: string): number {
  let score = 0;
  // Nearly every 5-letter .com is gone, so 6 and 7 letters come first.
  if (w.length === 6 || w.length === 7) score += 1;
  if (vowel(w[w.length - 1])) score += 1;
  score -= (w.match(/[^aeiou]{2}/g) ?? []).length * 0.5;
  return score;
}

export function cleanChunks(chunks: string[]): string[] {
  const clean = chunks.map((c) => c.toLowerCase().replace(/[^a-z]/g, "")).filter((c) => c.length >= 2 && c.length <= 6);
  return [...new Set(clean)];
}

export function generateNames(chunks: string[], count = 40, seed = Date.now(), maxLength = 8): string[] {
  const roots = cleanChunks(chunks);
  if (roots.length < 3) throw new Error("Give at least 3 chunks of 2-6 letters (a-z).");
  const random = rng(seed);
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)];
  const found = new Set<string>();
  for (let i = 0; i < 12000; i++) {
    const kind = random();
    const root = pick(roots);
    const word = kind < 0.45 ? join(root, pick(ENDS)) : kind < 0.65 ? join(pick(STARTS), root) : join(root, pick(roots));
    if (!roots.includes(word) && isSayable(word, maxLength) && !isAwkward(word)) found.add(word);
  }
  const ranked = [...found].map((w) => ({ w, s: quality(w) + random() * 2 })).sort((a, b) => b.s - a.s);
  // At most 3 names share an opening, so the list stays varied.
  const openings = new Map<string, number>();
  const out: string[] = [];
  for (const { w } of ranked) {
    const seen = openings.get(w.slice(0, 3)) ?? 0;
    if (seen >= 3) continue;
    openings.set(w.slice(0, 3), seen + 1);
    out.push(w);
    if (out.length >= count) break;
  }
  return out;
}
