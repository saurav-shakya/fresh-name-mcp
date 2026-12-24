import type { Metadata } from "next";
import { cookies } from "next/headers";
import { COOKIE, adminReady, sessionValid } from "../../lib/admin.ts";
import { redisReady } from "../../lib/redis.ts";
import { type Count, type Usage, readUsage } from "../../lib/usage.ts";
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
const what = (r: Usage["recent"][number]) => (r.kind === "call" ? r.tool : r.kind === "connect" ? "Connected" : "Blocked by rate limit");

function Bars({ title, note, rows, name = (s: string) => s }: { title: string; note?: string; rows: Count[]; name?: (s: string) => string }) {
  const top = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section>
      <h2>{title}</h2>
      {note && <p className="note">{note}</p>}
      {rows.length === 0 ? <p className="note">Nothing yet.</p> : (
        <ul className="bars">
          {rows.slice(0, 10).map((r) => (
            <li key={r.label}><span>{name(r.label)}</span><b>{num(r.count)}</b><i style={{ width: `${(r.count / top) * 100}%` }} /></li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function Admin({ searchParams }: { searchParams: Promise<{ days?: string; error?: string }> }) {
  const query = await searchParams;
  if (!adminReady()) {
    return <main className="admin"><h1>Panel is locked</h1><p>Set <code>ADMIN_PASSWORD</code> in the Vercel project settings, 12 characters or more, then redeploy.</p></main>;
  }
  if (!sessionValid((await cookies()).get(COOKIE)?.value)) {
    return (
      <main className="admin login">
        <h1>Usage panel</h1>
        <form action={login}>
          <label htmlFor="password">Password</label>
          <div className="row"><input id="password" name="password" type="password" autoComplete="current-password" required /><button>Open</button></div>
          {query.error && <p className="error" role="alert">{query.error === "wait" ? "Too many tries. Wait 15 minutes." : "That password is not right."}</p>}
        </form>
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
        <form action={logout}><button className="plain">Sign out</button></form>
      </header>
      <nav aria-label="Time range">
        {RANGES.map(([d, text]) => <a key={d} href={`/admin?days=${d}`} aria-current={d === range ? "page" : undefined}>{text}</a>)}
      </nav>
      {problem && <p className="error">{problem}</p>}
      {data && (
        <>
          <dl className="tiles">
            <div><dt>Requests</dt><dd>{num(data.calls)}</dd></div>
            <div><dt>Callers, estimated</dt><dd>{num(data.people)}</dd></div>
            <div><dt>Connections</dt><dd>{num(data.connects)}</dd></div>
            <div><dt>Failed</dt><dd>{num(data.errors)}</dd></div>
            <div><dt>Average time</dt><dd>{data.averageMs === null ? "–" : `${(data.averageMs / 1000).toFixed(1)}s`}</dd></div>
            <div><dt>Rate limited</dt><dd>{num(data.limited)}</dd></div>
          </dl>
          <p className="note">Claude and ChatGPT call from their own servers, so many of their users can look like one caller, and the country is the server’s. Direct clients such as Cursor and the website show the real country.</p>
          {range === 1
            ? <Columns title="Requests by hour, India time" unit="requests" rows={data.hours.map((n, h) => ({ label: `${h}:00`, value: n }))} />
            : <Columns title="Requests per day" unit="requests" rows={data.days.map((d) => ({ label: shortDay(d.day), value: d.calls, extra: `${num(d.people)} callers` }))} />}
          <div className="pair">
            <Bars title="Tools used" rows={data.tools} />
            <Bars title="Which AI app" note="Counts connections too." rows={data.clients} />
            <Bars title="Where from" note="Counts connections too." rows={data.countries} name={place} />
          </div>
          <section>
            <h2>Latest activity</h2>
            {data.recent.length === 0 ? <p className="note">Nothing yet. Check a name on the website and reload.</p> : (
              <div className="scroll" tabIndex={0} role="region" aria-label="Latest activity">
                <table>
                  <thead><tr><th>When</th><th>What</th><th>App</th><th>Country</th><th>Time</th><th>Result</th></tr></thead>
                  <tbody>{data.recent.map((r, i) => (
                    <tr key={i}><td>{time(r.at)}</td><td>{what(r)}</td><td title={r.agent}>{r.client === "Other" && r.agent ? r.agent.slice(0, 28) : r.client}</td><td>{place(r.country)}</td><td>{r.kind === "call" ? `${(r.ms / 1000).toFixed(1)}s` : "–"}</td><td>{r.ok ? "OK" : "Failed"}</td></tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </section>
          <p className="note">The names people check are never saved.</p>
        </>
      )}
    </main>
  );
}
