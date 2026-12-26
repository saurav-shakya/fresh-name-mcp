"use client";
import { useEffect, useRef, useState } from "react";
import type { Report } from "../lib/report";

type Status = "taken" | "likely_free" | "unknown";
const LABEL: Record<Status, string> = { taken: "Taken", likely_free: "Looks free", unknown: "Couldn’t check" };
const ICON: Record<Status, string> = { taken: "M4 4l8 8M12 4l-8 8", likely_free: "M3 8.5l3.5 3.5L13 4.5", unknown: "M3 8h10" };
const RISK: Record<Report["risk"], string> = { low: "Low risk so far", medium: "Some risk", high: "High risk", unknown: "Partly checked" };
const EXAMPLE: Report = {
  name: "Bijemo", risk: "low", reasons: ["No close match in the places checked."], not_checked: [],
  domains: ["com", "app", "in"].map((t) => ({ domain: `bijemo.${t}`, status: "likely_free", via: "registry" })),
  stores: ["Google Play", "App Store"].map((store) => ({ store, checked: true, matches: [] })),
  handles: {
    handle: "bijemo",
    results: [["GitHub", "https://github.com/bijemo", "likely_free"], ["YouTube", "https://www.youtube.com/@bijemo", "taken"], ["npm", "https://www.npmjs.com/package/bijemo", "likely_free"], ["Telegram", "https://t.me/bijemo", "likely_free"], ["Bluesky", "https://bsky.app/profile/bijemo.bsky.social", "likely_free"]]
      .map(([platform, url, status]) => ({ platform, url, status: status as Status })),
    check_yourself: [["Instagram", "https://www.instagram.com/bijemo/"], ["X", "https://x.com/bijemo"], ["TikTok", "https://www.tiktok.com/@bijemo"], ["LinkedIn", "https://www.linkedin.com/company/bijemo"]].map(([platform, url]) => ({ platform, url })),
  },
  trademark_links: [["India", "https://tmrsearch.ipindia.gov.in/tmrpublicsearch/"], ["US", "https://tmsearch.uspto.gov/"], ["Worldwide", "https://branddb.wipo.int/"]].map(([register, url]) => ({ register, url, note: "" })),
};
const PLACE: Record<string, string> = { "United States": "US", Worldwide: "WIPO" };
const TRY = ["Chehro", "Moodbar"];

function Mark({ status, text }: { status: Status; text?: string }) {
  return <span className={`mark ${status}`}><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICON[status]} /></svg>{text ?? LABEL[status]}</span>;
}

export default function Checker() {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const result = useRef<HTMLDivElement>(null);
  const latest = useRef(0);

  useEffect(() => {
    if (!report || !result.current) return;
    result.current.focus({ preventScroll: true });
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    result.current.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "nearest" });
  }, [report]);

  async function check(value: string) {
    const run = ++latest.current;
    setBusy(true); setError(""); setReport(null);
    try {
      const res = await fetch("/api/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: value }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "The check didn’t finish. Try again.");
      if (run === latest.current) setReport(data);
    } catch (e) {
      if (run === latest.current) setError(e instanceof TypeError ? "No connection. Check your internet and try again." : (e as Error).message);
    } finally {
      if (run === latest.current) setBusy(false);
    }
  }
  function edit(value: string) {
    latest.current++;
    setName(value); setReport(null); setError(""); setBusy(false);
  }

  return (
    <div>
      <form className="ask" onSubmit={(e) => { e.preventDefault(); if (!busy) check(name.trim()); }}>
        <input id="name" aria-label="Name to check" value={name} onChange={(e) => edit(e.target.value)} placeholder="Type a name" minLength={2} maxLength={40} required autoComplete="off" autoCapitalize="words" autoCorrect="off" spellCheck={false} enterKeyHint="search" />
        <button aria-disabled={busy}>{busy ? "Checking" : "Check"}</button>
      </form>
      <div className="try"><span>Try</span>{TRY.map((t) => <button key={t} type="button" onClick={() => { edit(t); check(t); }}>{t}</button>)}</div>
      <p className="saved">Searched names are saved for 30 days, without who searched.</p>
      <p role="status" className="sr">{busy ? `Checking ${name}` : ""}</p>
      {error && <p className="error" role="alert">{error}</p>}
      {report ? <div ref={result} className="result" tabIndex={-1} role="region" aria-labelledby="verdict"><Panel report={report} tag={RISK[report.risk]} /></div>
        : busy ? <div className="result" aria-hidden="true"><Waiting name={name} /></div>
        : !error && !name && <div className="result"><Panel report={EXAMPLE} tag="Example, December 2026" example /></div>}
    </div>
  );
}

function Waiting({ name }: { name: string }) {
  const handle = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  const groups = { Domains: ["com", "app", "in"].map((t) => `${handle}.${t}`), "App stores": ["Google Play", "App Store"], "Social handles": ["GitHub", "YouTube", "npm", "Telegram", "Bluesky"] };
  return <>
    <div className="verdict"><h2>{name}</h2></div>
    <div className="groups busy">{Object.entries(groups).map(([title, rows]) => <div key={title}><h3>{title}</h3><ul>{rows.map((r) => <li key={r}><span>{r}</span><span className="mark">Checking</span></li>)}</ul></div>)}</div>
  </>;
}

function Panel({ report, tag, example }: { report: Report; tag: string; example?: boolean }) {
  const { handles } = report;
  const out = { target: "_blank", rel: "noreferrer" };
  return <>
    <div className="verdict">
      <h2 id="verdict">{report.name}</h2>
      <span className={example ? undefined : report.risk} style={example ? { color: "var(--soft)" } : undefined}>{tag}</span>
      {!example && <p>{report.reasons.join(" ")}</p>}
    </div>
    <div className="groups">
      <div>
        <h3>Domains</h3>
        <ul>{report.domains.map((d) => <li key={d.domain}>
          {d.status === "likely_free" ? <a href={`https://www.namecheap.com/domains/registration/results/?domain=${d.domain}`} title="See price on Namecheap" {...out}>{d.domain}</a> : <span>{d.domain}</span>}
          <Mark status={d.status} /></li>)}</ul>
      </div>
      <div>
        <h3>App stores</h3>
        <ul>{report.stores.map((s) => {
          const close = s.matches[0];
          return <li key={s.store}><span>{s.store}{close && <small><a href={close.url} {...out}>{close.title}</a></small>}</span>
            {!s.checked ? <Mark status="unknown" /> : close && close.similarity >= 75 ? <Mark status="taken" text={`${close.similarity}% alike`} /> : <Mark status="likely_free" text="No close match" />}</li>;
        })}</ul>
      </div>
      {handles && <div>
        <h3>Social handles</h3>
        <ul>{handles.results.map((h) => <li key={h.platform}><a href={h.url} {...out}>{h.platform}</a><Mark status={h.status} /></li>)}</ul>
      </div>}
      <div className="yourself">
        <h3>Check these yourself</h3>
        <p><span>Trademarks in {report.trademark_links.map((t, i) => <span key={t.url}>{i > 0 && ", "}<a href={t.url} {...out}>{PLACE[t.register.split(" (")[0]] ?? t.register}</a></span>)}</span>
          {handles?.check_yourself.map((h) => <a key={h.platform} href={h.url} {...out}>{h.platform}</a>)}</p>
      </div>
    </div>
  </>;
}
