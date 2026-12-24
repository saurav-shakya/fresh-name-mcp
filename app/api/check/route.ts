import { clientIp, overLimit } from "../../../lib/net.ts";
import { DISCLAIMER, checkName } from "../../../lib/report.ts";

export const maxDuration = 30;

// POST, so names stay out of request logs.
export async function POST(req: Request) {
  if (overLimit(`web:${clientIp(req)}`, 15)) return Response.json({ error: "Too many checks. Try again in a minute." }, { status: 429 });
  const name = String((await req.json().catch(() => null))?.name ?? "").trim();
  if (!/^[a-z0-9][a-z0-9 .-]{1,39}$/i.test(name)) return Response.json({ error: "Use 2 to 40 English letters or numbers." }, { status: 400 });
  return Response.json({ ...(await checkName(name, ["com", "app", "in"], "in", true)), note: DISCLAIMER });
}
