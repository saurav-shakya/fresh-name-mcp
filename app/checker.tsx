"use client";
import { useState } from "react";
import type { Report } from "../lib/report";

const LABEL = { taken: "Taken", likely_free: "Likely free", unknown: "Not checked" } as const;
const RISK = { low: "Low risk so far", medium: "Some risk", high: "High risk", unknown: "Not enough data" } as const;

export default function Checker() {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState<Report | null>(null);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(""); setReport(null);
    try {
      const res = await fetch("/api/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setReport(data);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "The check failed. Try again.");
    } finally { setBusy(false); }
  }

  return (
    <section className="checker">
      <form onSubmit={run}>
        <label htmlFor="name">Name to check</label>
        <div className="row">
          <input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Chehro" maxLength={40} required autoComplete="off" autoCapitalize="off" spellCheck={false} />
          <button disabled={busy}>{busy ? "Checking…" : "Check"}</button>
        </div>
      </form>
      <div aria-live="polite">
        {error && <p className="error">{error}</p>}
        {report && (
          <div className="result">
            <p className={`stamp ${report.risk}`}>{RISK[report.risk]}</p>
            <h3>{report.name}</h3>
            <p>{report.reasons.join(" ")}</p>
            <ul>
              {report.domains.map((d) => <li key={d.domain}><span>{d.domain}</span><b className={d.status}>{LABEL[d.status]}</b></li>)}
              {report.stores.map((s) => (
                <li key={s.store}><span>{s.store}{s.matches[0] && <a href={s.matches[0].url}>{s.matches[0].title}</a>}</span>
                  <b>{!s.checked ? "Not checked" : s.matches[0] ? `${s.matches[0].similarity}% alike` : "No close match"}</b></li>
              ))}
              {report.handles?.results.map((h) => <li key={h.platform}><a href={h.url}>{h.platform} @{report.handles?.handle}</a><b className={h.status}>{LABEL[h.status]}</b></li>)}
              {report.handles?.check_yourself.map((h) => <li key={h.platform}><span>{h.platform} @{report.handles?.handle}</span><a href={h.url}>Look yourself</a></li>)}
              {report.trademark_links.map((t) => <li key={t.url}><span>Trademark: {t.register}</span><a href={t.url}>Search</a></li>)}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
