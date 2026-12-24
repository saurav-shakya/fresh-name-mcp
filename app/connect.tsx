"use client";
import { useState } from "react";

const APPS = ["Claude", "ChatGPT", "Cursor"] as const;

export default function Connect({ url }: { url: string }) {
  const [app, setApp] = useState<(typeof APPS)[number]>("Claude");
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);

  async function copy() {
    try { await navigator.clipboard.writeText(url); setCopied("yes"); } catch { setCopied("no"); }
    setTimeout(() => setCopied(null), 2500);
  }
  function move(e: React.KeyboardEvent) {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const next = APPS[(APPS.indexOf(app) + step + APPS.length) % APPS.length];
    setApp(next);
    document.getElementById(`tab-${next}`)?.focus();
  }

  return (
    <>
      <div className="address">
        <code>{url}</code>
        <button type="button" onClick={copy}><span aria-live="polite">{copied === "yes" ? "Copied" : copied === "no" ? "Select and copy" : "Copy address"}</span></button>
      </div>
      <div className="apps" role="tablist" aria-label="Choose your app" onKeyDown={move}>
        {APPS.map((a) => <button key={a} id={`tab-${a}`} type="button" role="tab" aria-selected={a === app} aria-controls="steps" tabIndex={a === app ? 0 : -1} onClick={() => setApp(a)}>{a}</button>)}
      </div>
      <div className="steps" id="steps" role="tabpanel" aria-labelledby={`tab-${app}`}>
        {app === "Claude" && <ol>
          <li>Open claude.ai, then Settings, then Connectors.</li>
          <li>Choose “Add custom connector” and paste the address.</li>
          <li>In a new chat, ask: “Find a fresh name for my habit tracking app.”</li>
        </ol>}
        {app === "ChatGPT" && <ol>
          <li>Open Settings and look for apps or connectors. Some plans don’t allow custom ones.</li>
          <li>Create a new one, paste the address and choose no authentication.</li>
          <li>In a new chat, ask: “Find a fresh name for my habit tracking app.”</li>
        </ol>}
        {app === "Cursor" && <ol>
          <li>Add this to <code>.cursor/mcp.json</code> in your project:<pre tabIndex={0}>{JSON.stringify({ mcpServers: { "fresh-name": { url } } }, null, 2)}</pre></li>
          <li>Ask the agent: “Find a fresh name for this project.”</li>
        </ol>}
      </div>
    </>
  );
}
