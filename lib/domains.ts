import { cached, get, mapLimit } from "./net.ts";

export type DomainStatus = "taken" | "likely_free" | "unknown";
export type DomainResult = { domain: string; status: DomainStatus; via: string };

const FALLBACK: Record<string, string> = {
  com: "https://rdap.verisign.com/com/v1/",
  net: "https://rdap.verisign.com/net/v1/",
  app: "https://pubapi.registry.google/rdap/",
  dev: "https://pubapi.registry.google/rdap/",
};

// IANA publishes which registry answers for each extension.
async function rdapServers(): Promise<Record<string, string>> {
  return cached("iana", 24 * 60, async () => {
    try {
      const res = await get("https://data.iana.org/rdap/dns.json");
      if (!res.ok) return FALLBACK;
      const data = (await res.json()) as { services: [string[], string[]][] };
      const map: Record<string, string> = { ...FALLBACK };
      for (const [tlds, urls] of data.services) {
        const url = urls.find((u) => u.startsWith("https://"));
        if (url) for (const tld of tlds) map[tld] = url.endsWith("/") ? url : url + "/";
      }
      return map;
    } catch {
      return FALLBACK;
    }
  }, (v) => v !== FALLBACK);
}

// Name servers prove a domain is taken. Their absence proves nothing.
async function hasNameServers(domain: string): Promise<boolean> {
  try {
    const res = await get(`https://cloudflare-dns.com/dns-query?name=${domain}&type=NS`, { accept: "application/dns-json" }, 4000);
    const data = (await res.json()) as { Answer?: { type: number }[] };
    return Boolean(data.Answer?.some((a) => a.type === 2));
  } catch {
    return false;
  }
}

export async function checkDomain(domain: string): Promise<DomainResult> {
  return cached(`d:${domain}`, 60, async () => {
    const tld = domain.slice(domain.indexOf(".") + 1);
    const base = (await rdapServers())[tld];
    if (base) {
      // Registries answer 429 to bursts, so wait and try again before giving up.
      for (const wait of [0, 1200, 2500, 4500]) {
        if (wait) await new Promise((r) => setTimeout(r, wait + Math.random() * 600));
        try {
          const res = await get(`${base}domain/${domain}`, { accept: "application/rdap+json" });
          if (res.status === 200) return { domain, status: "taken" as const, via: "registry" };
          if (res.status === 404) return { domain, status: "likely_free" as const, via: "registry" };
          if (res.status !== 429 && res.status < 500) break;
        } catch {
          break;
        }
      }
    }
    return (await hasNameServers(domain))
      ? { domain, status: "taken" as const, via: "dns" }
      : { domain, status: "unknown" as const, via: "none" };
  }, (r) => r.status !== "unknown");
}

export const checkDomains = (names: string[], tlds: string[]) =>
  mapLimit(names.flatMap((n) => tlds.map((t) => `${n}.${t}`)), 10, checkDomain);
