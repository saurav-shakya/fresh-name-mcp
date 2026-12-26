import { after } from "next/server";
import { clientIp, overLimit } from "../../../lib/net.ts";
import { DISCLAIMER, checkName } from "../../../lib/report.ts";
import { describe, record } from "../../../lib/usage.ts";

export const maxDuration = 30;

// POST, so names stay out of request logs.
export async function POST(req: Request) {
  if (overLimit(`web:${clientIp(req)}`, 15)) return Response.json({ error: "Too many checks. Try again in a minute." }, { status: 429 });
  const name = String((await req.json().catch(() => null))?.name ?? "").trim();
  if (!/^[a-z0-9][a-z0-9 .-]{1,39}$/i.test(name)) return Response.json({ error: "Use 2 to 40 English letters or numbers." }, { status: 400 });
  const started = Date.now();
  const report = await checkName(name, ["com", "app", "in"], "in", true);
  const ms = Date.now() - started;
  after(() => record({ kind: "call", tool: "website_check", ...describe(req), ok: true, ms }, clientIp(req), { names: [name.toLowerCase()], sounds: [] }));
  return Response.json({ ...report, note: DISCLAIMER });
}
