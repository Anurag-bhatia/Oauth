# Clearance: OAuth app readiness guides

**Will your OAuth app take an hour, or a quarter?** Clearance tells developers building AI agents what it takes to create
their own OAuth app with a provider and get it approved. It covers how hard it is, hands-on time vs time spent waiting on
the provider, what will block you, and which steps an agent can do for you. Every claim is tagged with its evidence.

- **Library:** 100 OAuth apps, with 6 verified guides chosen to cover different setup challenges
- **Live generation:** submit any app name or website, watch an agent research it, and get a shareable guide URL
- **Method & evidence page:** what we checked, what we corrected, and what is still uncertain

## Setup

```bash
cd app
npm install
cp .env.example .env.local   # add a free GEMINI_API_KEY (or ANTHROPIC_API_KEY)
npm run dev                   # http://localhost:3000
```

| Variable | Required | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | one of these two, for live generation | **Free** option ([get a key](https://aistudio.google.com/apikey)). Used first if set |
| `GEMINI_MODEL` | no | Defaults to `gemini-3.8-flash` |
| `ANTHROPIC_API_KEY` | one of these two, for live generation | Claude with server-side web search (paid, stronger research) |
| `GUIDE_MODEL` | no | Defaults to `claude-opus-5-5` |
| `BLOB_READ_WRITE_TOKEN` | on Vercel | Persists generated guides. Without it, guides save to `app/.data/` |

**Deploy to Vercel:** import the repo, set **Root Directory = `app`**, add `ANTHROPIC_API_KEY`, and connect a Blob store
(this sets `BLOB_READ_WRITE_TOKEN` automatically). Curated guides work without any keys.

## What I learned about the problem

A *provider OAuth app* (client ID, secret, scopes, redirect URIs) is registered once by the developer. Their *integration*
uses it, and each end user's *connection* is a token issued against it. Platforms offer *managed* OAuth apps for
prototyping, and developers outgrow them when they need their own brand on the consent screen, scopes the managed app
doesn't hold, or their own rate limits.

Writing OAuth code is the easy part. The pain is what developers can't see coming:

1. **Review gates that depend on scopes.** Google sign-in is instant, while `gmail.readonly` means restricted-scope
   verification plus a yearly third-party CASA assessment. `gmail.send` is only *sensitive*, so a send-only agent avoids CASA.
2. **Waiting dwarfs hands-on work.** Slack Marketplace: a few hours of work, then up to 10 business days plus up to 10 weeks of review.
3. **Gates that aren't called "review."** Unlisted Slack apps are limited to 1 req/min on history methods. Microsoft tenants
   block consent to unverified publishers. GitHub orgs restrict OAuth apps by default.
4. **Partner programs with no guaranteed outcome** (LinkedIn), where the right answer is to design around them.

## Key decisions

- **Difficulty is per use-case path, not per provider.** Each guide has a "your path" table: Google is T1 for sign-in and T3 for Gmail.
- **Effort and waiting time are shown separately.** That split is what decides a launch plan.
- **Four tiers:** self-serve instant · self-serve with gotchas · review required · partner/business gated. Tier 2 exists
  because many real blockers aren't formal reviews.
- **Evidence on every claim:** Tested (an agent probed it) / Sourced (official URL) / Inferred / Unverified, plus a
  "Still uncertain" box. Unknown timelines and costs are shown as unknown, never guessed.
- **Agent vs human split** in every step, based on where the probes actually stopped (login walls, admin portals).
- **Shareable by default:** stable URL, "copy summary for Slack," and print/PDF.

## How the agents work

1. **Research agent** (Claude Opus 5.5 with server-side `web_search` and `web_fetch`) finds official developer docs,
   review policies, and limits. Fetched pages are treated as untrusted data.
2. **`probe_endpoint` tool:** a guarded HTTPS GET (public hostnames only, no redirects followed, 10 s timeout) the agent
   uses to test console login walls, authorize-endpoint behavior with fake client IDs, and OIDC discovery documents.
   These results back the "Tested" tags.
3. **Composer:** structured outputs (Zod schema) turn the notes into a guide. The evidence tags must match what the notes support.
4. **Free path (Gemini):** Google Search grounding isn't free on current Gemini models, so the Gemini agent has no
   search engine. It researches with its own `fetch_page` tool, starting from official URLs it knows or the provider
   homepage and following the docs links each page returns. Free quotas are small (about 20 requests/day per model per project, and a guide uses roughly 8–12), so calls fail over across models and across multiple comma-separated keys in `GEMINI_API_KEY`. A test run for Zoom read about 30 official pages, ran 4 probes, and finished in about 4 minutes. Expect thinner
   research than the Claude path for obscure apps. Note that Google may use free-tier data to improve its products.
5. Progress streams to the browser as NDJSON (searches, pages read, probes, agent notes). The guide is saved and the user is redirected to its URL.

Code: `app/src/lib/agent.ts` (agent), `app/src/lib/schema.ts` (guide schema), `app/src/data/guides/*` (curated guides).

## Verification

For the six curated guides, parallel fetch agents read 30+ official pages and checked 24 high-stakes claims that I had
drafted from memory. **13 were corrected**, 7 confirmed, and 4 couldn't be verified. Examples:

- GitHub OAuth apps allow **10** callback URLs, not 1, and tokens now **expire after 8 h by default** (mandatory for new apps from Jan 5, 2027)
- Slack needs **no review** to distribute, but unlisted apps got Tier 1 history limits in May 2025
- Google sensitive-scope review is "up to 10 days," not "a few weeks." Google's own pages disagree on brand-verification time, and the guide shows both
- Microsoft publisher verification is **free**. The consent block for unverified apps applies only when risk-based step-up consent is on
- Couldn't verify: CASA assessment cost, Microsoft client-secret max lifetime, LinkedIn's Company Page requirement

I also ran 13 live probes, for example Google's authorize endpoint returning `invalid_client` for unknown client IDs,
login walls on the GitHub, Google Cloud, and Entra consoles, and the OIDC discovery docs for Google, Microsoft, LinkedIn, and Slack.
Everything is listed on `/method` and in each guide's Evidence section.

## Limitations

- No real provider apps were created and no reviews were submitted. Timelines are what providers state, not measured approvals.
- Generated guides aren't human-reviewed. Sites that block automated fetches produce thinner guides.
- Guides go stale. Each is dated, and generated guides can be regenerated. Next step: scheduled re-checks that diff sources.
- Generation takes about 1–3 minutes and costs a few cents to tens of cents per guide. There's no rate limiting or auth (fine for a demo, not for production).

## What I'd build next

1. Community-reported wait times ("approved in 9 days, Nov 2026"), the most valuable missing signal
2. Agent-assisted setup in the user's own browser session: fill consent-screen forms and draft scope justifications for the human to submit
3. Scheduled freshness checks with change alerts ("Slack changed its rate limits")
4. Generate and human-review all 100 guides, prioritized by integration demand
