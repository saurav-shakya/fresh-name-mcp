/** Follows one real name through the tool, so a visitor sees what the project does. */
export default function Story() {
  return (
    <section className="block" id="how">
      <h2>How a fresh name is made</h2>
      <p>AI repeats names it has already seen. Fresh Name builds new words from sounds, then throws out the ones that are taken. Here is a real run for an emoji battery app.</p>
      <ol className="story">
        <li>
          <h3>Your idea becomes sounds</h3>
          <p>The AI clips short pieces from words about your app.</p>
          <div className="sounds"><span><b>bij</b>li<small>electricity</small></span><span><b>emo</b>ji<small>the faces</small></span></div>
        </li>
        <li>
          <h3>Sounds become a new word</h3>
          <p>Code joins them and keeps only words you can say easily.</p>
          <div className="mini" aria-label="Example name: Bijemo">Bijemo</div>
        </li>
        <li>
          <h3>The word gets checked</h3>
          <p>Taken names are dropped. The rest come back with their risks.</p>
          <ul className="proof">
            <li><span>bijemo.com, .app, .in</span><b className="likely_free">Looked free</b></li>
            <li><span>Google Play, App Store</span><b className="likely_free">No close match</b></li>
            <li><span>YouTube handle</span><b className="taken">Taken</b></li>
          </ul>
        </li>
      </ol>
      <p className="fact"><strong>80 of 120</strong> new words in that run already had their .com taken. That is why every name gets checked.</p>
      <p className="when-run">Run in December 2026. Results change as people register names.</p>
    </section>
  );
}
