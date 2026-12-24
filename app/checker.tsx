"use client";
import { useEffect, useRef, useState } from "react";
import type { Report } from "../lib/report";

type Status = "taken" | "likely_free" | "unknown";
const LABEL: Record<Status, string> = { taken: "Taken", likely_free: "Looks free", unknown: "Couldn’t check" };
const ICON: Record<Status, string> = { taken: "M4 4l8 8M12 4l-8 8", likely_free: "M3 8.5l3.5 3.5L13 4.5", unknown: "M3 8h10" };
const VERDICT: Record<Report["risk"], (n: string) => string> = {
  low: (n) => `${n} looks free so far`,
  medium: (n) => `${n} has some risk`,
  high: (n) => `${n} is a risky pick`,
  unknown: (n) => `${n} is only partly checked`,
};
const TRY = ["Chehro", "Bijemo", "Moodbar"];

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

  const handles = report?.handles;
  return (
    <div>
      <form className="plate" onSubmit={(e) => { e.preventDefault(); if (!busy) check(name.trim()); }}>
        <div className="face">
          <label htmlFor="name">Name to check</label>
          <input id="name" value={name} onChange={(e) => edit(e.target.value)} placeholder="Type it here" style={{ "--len": Math.max(6, name.length || 12) } as React.CSSProperties} minLength={2} maxLength={40} required autoComplete="off" autoCapitalize="words" autoCorrect="off" spellCheck={false} enterKeyHint="search" />
          <button className="go" aria-disabled={busy}>{busy ? "Checking…" : "Check this name"}</button>
        </div>
      </form>
      <div className="try"><span>Or try</span>{TRY.map((t) => <button key={t} type="button" onClick={() => { edit(t); check(t); }}>{t}</button>)}</div>

      <div role="status">
        {busy && <div className="wait">Checking {name}. This takes a few seconds.
          <ul><li>Domain registries</li><li>Google Play and the App Store</li><li>Social handles</li></ul></div>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {report && (
        <div className="result" ref={result} tabIndex={-1} role="region" aria-labelledby="verdict">
          <div className={`verdict ${report.risk}`}>
            <h2 id="verdict">{VERDICT[report.risk](report.name)}</h2>
            <p>{report.reasons.join(" ")} Trademarks still need a search.</p>
          </div>
          <div className="groups">
            <div>
              <h3>Domains</h3>
              <ul>{report.domains.map((d) => (
                <li key={d.domain}><span>{d.domain}{d.status === "likely_free" && <small><a href={`https://www.namecheap.com/domains/registration/results/?domain=${d.domain}`} target="_blank" rel="noreferrer">See price on Namecheap</a></small>}</span><Mark status={d.status} /></li>
              ))}</ul>
            </div>
            <div>
              <h3>App stores</h3>
              <ul>{report.stores.map((s) => {
                const close = s.matches[0];
                return <li key={s.store}><span>{s.store}{close && <small>Closest: <a href={close.url} target="_blank" rel="noreferrer">{close.title}</a></small>}</span>
                  {!s.checked ? <Mark status="unknown" /> : close && close.similarity >= 75 ? <Mark status="taken" text={`${close.similarity}% alike`} /> : <Mark status="likely_free" text="No close match" />}</li>;
              })}</ul>
            </div>
            {handles && <div>
              <h3>Social handles</h3>
              <ul>
                {handles.results.map((h) => <li key={h.platform}><a href={h.url} target="_blank" rel="noreferrer">{h.platform}</a><Mark status={h.status} /></li>)}
                <li><span>Open to check: {handles.check_yourself.map((h, i) => <span key={h.platform}>{i > 0 && ", "}<a href={h.url} target="_blank" rel="noreferrer">{h.platform}</a></span>)}</span></li>
              </ul>
            </div>}
            <div>
              <h3>Trademarks</h3>
              <p className="hint">Not checked here. Search the name and its sound-alikes in classes 9 and 42.</p>
              <ul>{report.trademark_links.map((t) => <li key={t.url}><a href={t.url} target="_blank" rel="noreferrer">{t.register}</a></li>)}</ul>
            </div>
          </div>
          <p className="fine">This is a first look, not legal clearance. A domain that looks free can still be reserved or cost extra, so confirm it where you buy.</p>
        </div>
      )}
    </div>
  );
}
