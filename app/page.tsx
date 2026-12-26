import { headers } from "next/headers";
import Checker from "./checker";
import Connect from "./connect";
import "./home.css";

const REPO = "https://github.com/saurav-shakya/fresh-name-mcp";

export default async function Page() {
  const host = (await headers()).get("host") ?? "localhost:3000";
  const url = `${host.startsWith("localhost") ? "http" : "https"}://${host}/mcp`;
  return (
    <main className="home">
      <header className="bar">
        <strong><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 3H3v14h14v-5" /><path d="M7.5 9.5l3 3L17.5 4" /></svg>Fresh Name</strong>
        <nav aria-label="Main"><a href="#how">How it works</a><a href="#connect">Add to your AI</a><a href={REPO}>GitHub</a></nav>
      </header>

      <section className="hero">
        <h1>Is that name really free?</h1>
        <p>Check domains, app stores and social handles in one go.</p>
        <Checker />
      </section>

      <section className="block" id="how">
        <h2>Need a name? Your AI can make one.</h2>
        <ol className="flow">
          <li><div><span><b>bij</b><i>li</i></span><i>+</i><span><b>emo</b><i>ji</i></span></div><p>Take sounds from your idea</p></li>
          <li><div><b>bijemo</b></div><p>Join them into a new word</p></li>
          <li><div><b className="likely_free">bijemo.com</b></div><p>Keep it only if it looks free</p></li>
        </ol>
      </section>

      <section className="block" id="connect">
        <h2>Add it to your AI</h2>
        <Connect url={url} />
      </section>

      <footer>
        <details><summary>Privacy and limits</summary>
          <p>Names you check go to the registries, app stores and social sites. We save the searched words for 30 days to see what people look for, without who searched, from which app or country. We count requests by tool, AI app and country, and page visits, without cookies. Trademarks are not checked, so ask a trademark lawyer before you spend on branding.</p>
        </details>
        <a href={REPO}>Open source, MIT</a>
      </footer>
    </main>
  );
}
