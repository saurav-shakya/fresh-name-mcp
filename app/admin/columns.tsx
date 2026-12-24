"use client";
import { useState } from "react";

type Row = { label: string; value: number; extra?: string };

export function Columns({ title, unit, rows }: { title: string; unit: string; rows: Row[] }) {
  const [at, setAt] = useState<number | null>(null);
  const raw = Math.max(...rows.map((r) => r.value));
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 50000, 100000].find((s) => s * 4 >= raw) ?? raw / 4;
  const top = step * 4;
  const shown = at === null ? null : rows[at];
  return (
    <section>
      <h2>{title}</h2>
      <p className="readout" aria-live="polite">{shown ? <><b>{shown.value.toLocaleString("en-IN")}</b> {unit}, {shown.label}{shown.extra ? `, ${shown.extra}` : ""}</> : "Touch or hover a column for its number."}</p>
      <div className="plot" onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)}>
        <div className="grid" aria-hidden="true">{[4, 2, 0].map((k) => <span key={k} style={{ bottom: `${k * 25}%` }}>{(k * step).toLocaleString("en-IN")}</span>)}</div>
        <div className="cols">
          {rows.map((r, i) => (
            <button key={i} type="button" className={i === at ? "on" : ""} aria-label={`${r.label}: ${r.value} ${unit}`} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onClick={() => setAt(i)}>
              <i style={{ height: `${(r.value / top) * 100}%` }} />
            </button>
          ))}
        </div>
      </div>
      <div className="ends" aria-hidden="true"><span>{rows[0].label}</span><span>{rows[rows.length - 1].label}</span></div>
      <details><summary>Show as table</summary>
        <table><tbody>{rows.map((r, i) => <tr key={i}><td>{r.label}</td><td>{r.value}</td>{r.extra && <td>{r.extra}</td>}</tr>)}</tbody></table>
      </details>
    </section>
  );
}
