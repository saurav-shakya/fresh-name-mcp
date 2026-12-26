# Fresh Name MCP

AI models suggest names they have already seen, so many are taken. This MCP server invents new words in code, then checks them live. It works with Claude, ChatGPT, Cursor and any client that supports remote MCP servers. No account or API key is needed.

## Tools

| Tool | What it does |
| --- | --- |
| `find_fresh_names` | Invents names, drops taken domains, checks both app stores, ranks by risk |
| `check_name` | Full check of one name, with trademark search links |
| `check_domains` | Up to 20 names across several extensions |
| `check_handles` | GitHub, YouTube, Telegram, Bluesky and npm handles for up to 5 names |
| `compare_names` | Scores how alike names look and sound, including Hindi-English spellings |
| `generate_names` | Raw ideas, unchecked |

There is also a `name_my_app` prompt. The AI picks short sound chunks that fit the product (chamak gives `cham`) and the server does the rest.

## Where the data comes from

- **Domains:** official registry lookups (RDAP), with DNS as a backup. A failed lookup is reported as `unknown`, never as free. Some extensions, such as .io, .co and .me, publish no registry lookup, so they can show `taken` or `unknown` but never free.
- **Google Play:** the public search page. Google has no official search API, so this can break when the page changes. It then reports "not checked".
- **App Store:** Apple's public search API.
- **Social handles:** public profile pages. Instagram, X, TikTok and LinkedIn block automated checks, so you get links to open yourself.
- **Trademarks:** not checked, because the registers block automated lookups or need a key. The tools return links to the IP India, USPTO and WIPO searches.
- **Web follow-up:** `find_fresh_names` and `check_name` also return ready-made web searches for trademarks, Instagram and X. AI apps with web search can run them. Finding nothing there does not mean a name is free.

This is a first screen, not legal clearance.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm test
npm run dev
```

The MCP endpoint is `http://localhost:3000/mcp`. It deploys to Vercel with no required settings.

`GET /api/status` tests every live source with fixed inputs and shows which one broke.

## Usage panel

`/admin` shows requests, estimated users, searched names, sound pieces sent by AI apps, tools, AI apps, countries, errors and speed. It is off until you set it up:

1. In the Vercel project, open Storage, add Upstash for Redis and connect it. This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
2. Add an environment variable `ADMIN_PASSWORD` with 12 characters or more.
3. Redeploy.

Searched names and sound pieces are saved as a daily count for 30 days, up to 500 of each per day. They are kept apart from the caller, app, country and time. IP addresses are never stored. Addresses only feed a one-way count (HyperLogLog). AI apps such as Claude call from their own servers, so user and country figures for them are rough.

The website also uses Vercel Web Analytics for page visits. Turn it on in the project's Analytics tab.

## Limits

Rate limits and the cache live in memory, per server instance. Move them to Redis before heavy use.

## License

MIT
