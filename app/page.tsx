import { headers } from "next/headers";
import Checker from "./checker";

export default async function Page() {
  const host = (await headers()).get("host") ?? "localhost:3000";
  const url = `${host.startsWith("localhost") ? "http" : "https"}://${host}/mcp`;
  return (
    <main>
      <header>
        <p className="brand">Fresh Name MCP</p>
        <h1>Is that name really free?</h1>
        <p className="lead">AI suggests names it has already seen. This checks domains, app stores and social handles, and catches names that only sound alike.</p>
      </header>
      <Checker />
      <section>
        <h2>Use it inside your AI</h2>
        <p>Free, with no account and no API key. Add this address as a connector:</p>
        <code className="url">{url}</code>
        <dl>
          <dt>Claude</dt><dd>Settings, Connectors, Add custom connector, then paste the address.</dd>
          <dt>ChatGPT</dt><dd>Add it as a custom app or connector in settings, where your plan allows it. Choose no authentication.</dd>
          <dt>Cursor</dt><dd>Add this to <code>.cursor/mcp.json</code>:<pre>{JSON.stringify({ mcpServers: { "fresh-name": { url } } }, null, 2)}</pre></dd>
        </dl>
        <p>Then ask: “Find a fresh name for my habit tracking app. Check it properly.”</p>
      </section>
      <section>
        <h2>What it can’t tell you</h2>
        <p>It does not search trademark registers. You get direct links to the India, US and WIPO searches, and a lawyer should confirm the final name. Instagram, X, TikTok and LinkedIn block automatic checks, so you open those links yourself. Names you check go to the domain registries, app stores and social sites to run the search, and stay in memory for a few hours at most. They are never saved. We do count requests, by tool, AI app and country, and page visits, without cookies.</p>
      </section>
      <footer><a href="https://github.com/saurav-shakya/fresh-name-mcp">Source on GitHub</a></footer>
    </main>
  );
}
