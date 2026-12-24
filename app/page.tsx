import { headers } from "next/headers";
import Checker from "./checker";
import Connect from "./connect";
import Story from "./story";
import "./home.css";

const REPO = "https://github.com/saurav-shakya/fresh-name-mcp";

export default async function Page() {
  const host = (await headers()).get("host") ?? "localhost:3000";
  const url = `${host.startsWith("localhost") ? "http" : "https"}://${host}/mcp`;
  return (
    <main className="home">
      <header className="bar">
        <strong>Fresh Name</strong>
        <nav aria-label="Main"><a href="#how">How it works</a><a href="#connect">Add to your AI</a><a href={REPO}>GitHub</a></nav>
      </header>

      <h1>Is that name really free?</h1>
      <p className="lead">Fresh Name checks whether your app or startup name is already taken. It also helps Claude, ChatGPT and Cursor invent new names that aren’t.</p>
      <Checker />

      <div className="ways">
        <div><h2>Have a name in mind?</h2><p>Type it on the plate. You see its domains, app store matches, look-alikes and social handles in a few seconds.</p></div>
        <div><h2>Still need a name?</h2><p>Tell your AI what you’re building. It invents names and checks them with Fresh Name. <a href="#connect">Add it to your AI</a></p></div>
      </div>

      <Story />

      <section className="block" id="connect">
        <h2>Get names from your AI, already checked</h2>
        <p>Add this address to Claude, ChatGPT or Cursor once. Then ask for a name in plain words, in English, Hindi or Hinglish. Free, with no account.</p>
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
