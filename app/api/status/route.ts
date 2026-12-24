import { checkDomain } from "../../../lib/domains.ts";
import { findFresh } from "../../../lib/report.ts";
import { checkHandles } from "../../../lib/social.ts";
import { checkAppStore, checkPlay } from "../../../lib/stores.ts";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

/** Live health check with fixed inputs, so a changed store page or registry shows up here first. */
export async function GET() {
  const started = Date.now();
  const [com, app, inn, free, play, apple, fresh, used, unused] = await Promise.all([
    checkDomain("google.com"), checkDomain("cash.app"), checkDomain("google.in"), checkDomain("zqxvkjwpfresh7731.com"),
    checkPlay("WhatsApp", "in"), checkAppStore("WhatsApp", "in"),
    findFresh(["cham", "bij", "volt", "glo", "mood", "zap", "chehr", "tik", "jhil", "rang"], 5, ["com", "app", "in"], "in", 11),
    checkHandles("telegram"), checkHandles("zqxv7731kjwp"),
  ]);
  const checks = {
    com_registry: com.status === "taken" && com.via === "registry",
    app_registry: app.status === "taken" && app.via === "registry",
    in_registry: inn.status === "taken" && inn.via === "registry",
    free_domain: free.status === "likely_free",
    google_play: play.matches[0]?.similarity === 100,
    app_store: apple.matches.some((m) => m.similarity >= 90),
    fresh_names: fresh.names.length > 0,
  };
  const handles = Object.fromEntries(used.results.map((r, i) => [r.platform, r.status === "taken" && unused.results[i].status === "likely_free"]));
  const ok = [...Object.values(checks), ...Object.values(handles)].every(Boolean);
  return Response.json({ ok, checks, handles, ms: Date.now() - started, sample: fresh }, { status: ok ? 200 : 503 });
}
