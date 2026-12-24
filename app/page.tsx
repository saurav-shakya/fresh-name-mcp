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
        <strong>Fresh Name</strong>
        <nav aria-label="Main"><a href="#connect">Add to your AI</a><a href={REPO}>GitHub</a></nav>
      </header>

      <h1>Is that name really free?</h1>
      <p className="lead">Put a name on the plate. We check its domains, app stores and social handles, and look for names that sound the same.</p>
      <Checker />

      <section className="block" id="connect">
        <h2>Get names from your AI, already checked</h2>
        <p>AI tends to suggest names that are taken. Add this address to Claude, ChatGPT or Cursor and it will invent new words, then check them before showing you. Free, with no account.</p>
        <Connect url={url} />
      </section>

      <section className="block">
        <h2>What a check covers</h2>
        <div className="two">
          <div>
            <h3>Checked live</h3>
            <ul>
              <li>.com, .app and .in domains, at the official registries</li>
              <li>Apps on Google Play and the App Store with a similar spelling or sound</li>
              <li>GitHub, YouTube, Telegram, Bluesky and npm handles</li>
            </ul>
          </div>
          <div>
            <h3>Left for you</h3>
            <ul>
              <li>Trademarks. You get links to the India, US and WIPO searches</li>
              <li>Instagram, X, TikTok and LinkedIn, which you open from the result</li>
              <li>The final yes. Ask a trademark lawyer before you spend on branding</li>
            </ul>
          </div>
        </div>
      </section>

      <footer>
        <p>Names you check are sent to the registries, app stores and social sites to run the search. They stay in memory for a few hours at most and are never saved. We count requests by tool, AI app and country, and page visits, without cookies.</p>
        <p>Open source under the MIT license. <a href={REPO}>See the code</a></p>
      </footer>
    </main>
  );
}
