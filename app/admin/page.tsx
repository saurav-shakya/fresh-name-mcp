import type { Metadata } from "next";
import { cookies } from "next/headers";
import { COOKIE, adminReady, sessionValid } from "../../lib/admin.ts";
import { redisReady } from "../../lib/redis.ts";
import { type Count, type Usage, WORD_DAYS, readUsage } from "../../lib/usage.ts";
import { login, logout } from "./actions.ts";
import { Columns } from "./columns.tsx";
import "./admin.css";

export const metadata: Metadata = { title: "Usage | Fresh Name MCP", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const RANGES = [[1, "Today"], [7, "7 days"], [30, "30 days"], [90, "90 days"]] as const;
const num = (n: number) => n.toLocaleString("en-IN");
const places = new Intl.DisplayNames(["en"], { type: "region" });
const place = (code: string) => (code === "??" ? "Unknown" : places.of(code) ?? code);
const shortDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const time = (ms: number) => new Date(ms).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const TOOL: Record<string, string> = {
  find_fresh_names: "Find fresh names", check_name: "Check one name", check_domains: "Check domains", check_handles: "Check handles",
  compare_names: "Compare names", generate_names: "Generate names", website_check: "Website check", unknown: "Unknown tool",
};
const tool = (t = "unknown") => TOOL[t] ?? t;
const what = (r: Usage["recent"][number]) => (r.kind === "call" ? tool(r.tool) : r.kind === "connect" ? "Connected" : "Blocked, too many requests");
const seconds = (ms: number) => (ms < 100 ? "under 0.1s" : `${(ms / 1000).toFixed(1)}s`);

function change(now: number, before: number, range: number): string {
  const span = range === 1 ? "all of yesterday" : `the ${range} days before`;
  if (!before) return now ? `Nothing recorded for ${span}` : "No requests yet";
  const pct = Math.round(((now - before) / before) * 100);
  return pct === 0 ? `Same as ${span}` : `${Math.abs(pct)}% ${pct > 0 ? "more" : "fewer"} than ${span}`;
}

function Bars({ title, rows, name = (s: string) => s }: { title: string; rows: Count[]; name?: (s: string) => string }) {
  const top = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section>
      <h2>{title}</h2>
      {rows.length === 0 ? <p className="note">Nothing yet.</p> : (
        <ul className="bars">
          {rows.slice(0, 8).map((r) => (
            <li key={r.label}><span>{name(r.label)}</span><b>{num(r.count)}</b><i style={{ width: `${(r.count / top) * 100}%` }} /></li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Words({ title, rows, empty }: { title: string; rows: Count[]; empty: string }) {
  const item = (r: Count) => <li key={r.label}><span>{r.label}</span><b>{num(r.count)}</b></li>;
  return (
    <section>
      <h2>{title}</h2>
      {rows.length === 0 ? <p className="note">{empty}</p> : (
        <>
          <ul className="words">{rows.slice(0, 15).map(item)}</ul>
          {rows.length > 15 && <details className="help"><summary>Show {num(Math.min(rows.length, 200) - 15)} more</summary><ul className="words">{rows.slice(15, 200).map(item)}</ul></details>}
        </>
      )}
    </section>
  );
}

export default async function Admin({ searchParams }: { searchParams: Promise<{ days?: string; error?: string }> }) {
  const query = await searchParams;
  if (!adminReady()) {
    return <main className="admin gate"><h1>Panel is locked</h1><p>Set <code>ADMIN_PASSWORD</code> in the Vercel project settings, 12 characters or more, then redeploy.</p></main>;
  }
  if (!sessionValid((await cookies()).get(COOKIE)?.value)) {
    return (
      <main className="admin gate">
        <h1>Usage panel</h1>
        <p className="note">Only the owner of Fresh Name can open this.</p>
        <form action={login}>
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required aria-describedby={query.error ? "problem" : undefined} />
          {query.error && <p id="problem" className="error" role="alert">{query.error === "wait" ? "Too many tries. Wait 15 minutes, then try again." : "That password is not right."}</p>}
          <button>Open panel</button>
        </form>
        <a href="/">Back to the website</a>
      </main>
    );
  }

  const range = RANGES.find(([d]) => String(d) === query.days)?.[0] ?? 7;
  let data: Usage | null = null;
  let problem = "";
  if (!redisReady()) problem = "No storage is connected, so nothing is being counted. In Vercel, open this project, then Storage, add Upstash for Redis, connect it and redeploy.";
  else try { data = await readUsage(range); } catch { problem = "Could not read the usage data. Check that the Redis store is running, then reload."; }

  return (
    <main className="admin">
      <header className="top">
        <h1>Usage</h1>
        <div>
          <a href="/">Website</a>
          <form action={logout}><button className="plain">Sign out</button></form>
        </div>
      </header>
      <nav className="ranges" aria-label="Time range">
        {RANGES.map(([d, text]) => <a key={d} href={`/admin?days=${d}`} aria-current={d === range ? "page" : undefined}>{text}</a>)}
      </nav>
      {problem && <p className="error" role="alert">{problem}</p>}
      {data && (
        <>
          <div className="summary">
            <div className="total">
              <p>Requests</p>
              <strong>{num(data.calls)}</strong>
              <p>{change(data.calls, data.before, range)}</p>
            </div>
            <dl>
              <div><dt>Users, estimated</dt><dd>{num(data.people)}</dd></div>
              <div><dt>Connections</dt><dd>{num(data.connects)}</dd></div>
              <div><dt>Average time</dt><dd>{data.averageMs === null ? "–" : `${(data.averageMs / 1000).toFixed(1)}s`}</dd></div>
              <div><dt>Failed</dt><dd className={data.errors ? "high" : undefined}>{num(data.errors)}</dd></div>
              <div><dt>Blocked</dt><dd>{num(data.limited)}</dd></div>
            </dl>
          </div>
          <div className="sheet">
            {range === 1
              ? <Columns title="Requests by hour, India time" unit="requests" rows={data.hours.map((n, h) => ({ label: `${h}:00`, value: n }))} />
              : <Columns title="Requests per day" unit="requests" rows={data.days.map((d) => ({ label: shortDay(d.day), value: d.calls, extra: `${num(d.people)} users` }))} />}
          </div>
          <div className="sheet">
            <div className="trio">
              <Bars title="Tools" rows={data.tools} name={tool} />
              <Bars title="AI apps" rows={data.clients} />
              <Bars title="Countries" rows={data.countries} name={place} />
            </div>
            <details className="help"><summary>Why users and countries are rough</summary>
              <p>Claude and ChatGPT call from their own servers. Many of their users can look like one user, and the country is the server’s. Cursor and the website show the person’s own country. App and country counts include connections.</p>
            </details>
          </div>
          <div className="sheet">
            <div className="duo">
              <Words title="Searched names" rows={data.names} empty="Nothing yet. New searches show up here." />
              <Words title="Sounds sent for new names" rows={data.sounds} empty="Nothing yet. These come from AI apps." />
            </div>
            <p className="note">{range > WORD_DAYS ? `Last ${WORD_DAYS} days only. ` : ""}Words are deleted after {WORD_DAYS} days and are not linked to a user.</p>
          </div>
          <section className="sheet">
            <h2>Latest activity</h2>
            {data.recent.length === 0 ? <p className="note">Nothing yet. Check a name on the website, then reload this page.</p> : (
              <ul className="log">
                {data.recent.map((r, i) => (
                  <li key={i}>
                    <div><b>{what(r)}</b>{!r.ok && r.kind === "call" && <span className="high"> Failed</span>}<small title={r.agent}>{r.client === "Other" && r.agent ? r.agent.slice(0, 32) : r.client}, {r.country === "??" ? "country unknown" : place(r.country)}</small></div>
                    <div className="when">{time(r.at)}{r.kind === "call" && <small>{seconds(r.ms)}</small>}</div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <p className="note">For website visitors, open Analytics in Vercel.</p>
        </>
      )}
    </main>
  );
}
