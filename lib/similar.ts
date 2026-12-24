// How alike two names look and sound. Tuned for Hindi-English spelling habits.
export function normalise(name: string): string {
  return name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");
}

export function soundKey(name: string): string {
  return normalise(name)
    .replace(/ph/g, "f").replace(/(ck|q)/g, "k").replace(/x/g, "ks")
    .replace(/sh/g, "s").replace(/ch/g, "C").replace(/c(?=[eiy])/g, "s").replace(/c/g, "k").replace(/C/g, "c")
    .replace(/([bdgjkt])h/g, "$1").replace(/w/g, "v").replace(/z/g, "j")
    .replace(/(ee|ea|y)/g, "i").replace(/(oo|ou)/g, "u")
    .replace(/(?<=[aeiou])h(?![aeiou])/g, "").replace(/(.)\1+/g, "$1");
}

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

const ratio = (a: string, b: string) => (a && b ? 1 - distance(a, b) / Math.max(a.length, b.length) : 0);

/** 0 to 100. 100 means same spelling or same sound. */
export function similarity(a: string, b: string): number {
  return Math.round(100 * Math.max(ratio(normalise(a), normalise(b)), ratio(soundKey(a), soundKey(b))));
}

/** Compares against an app title, which often reads "Name: tagline" or "Name - tagline". */
export function titleSimilarity(name: string, title: string): number {
  const brand = title.split(/\s*[:|–—]\s*|\s+-\s+/)[0];
  const words = title.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 4);
  const whole = Math.max(similarity(name, title), similarity(name, brand));
  // One exact-sounding word inside a longer title still matters, but a bit less.
  const inside = words.some((w) => similarity(name, w) === 100) ? 90 : 0;
  return Math.max(whole, inside);
}
