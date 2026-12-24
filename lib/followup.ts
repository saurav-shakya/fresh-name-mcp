export type FollowUp = { why: string; searches: { name: string; queries: string[] }[]; how_to_report: string };

/** Web searches for the AI app to run, covering what this server cannot check itself. */
export function webFollowUp(names: string[], country: string): FollowUp {
  const place = country === "in" ? "India" : country === "us" ? "USA" : country.toUpperCase();
  return {
    why: "Trademark registers, Instagram and X block automated checks, so a web search is the best available second look.",
    searches: names.slice(0, 3).map((name) => ({
      name,
      queries: [`"${name}" trademark ${place}`, `"${name}" company OR brand OR app`, `"${name}" Instagram OR X official account`],
    })),
    how_to_report: "If you have web search, run these before you recommend a name, and say what you found with links. Treat a business in the same field, or one with a similar sound, as a risk. Finding nothing does not mean the name is free: call it 'nothing found on the web' and still ask the user to search the trademark register. If you have no web search, say this step was not done.",
  };
}
