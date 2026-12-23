import type { Guide } from "@/lib/schema";

const AUTH = "https://developers.notion.com/docs/authorization";
const PUB = "https://developers.notion.com/guides/connections-and-tokens/public-integrations/overview";
const MKT = "https://developers.notion.com/guides/connections-and-tokens/public-integrations/marketplace-listing";
const LIMITS = "https://developers.notion.com/reference/request-limits";

export const notion: Guide = {
  slug: "notion",
  origin: "curated",
  updatedAt: "2026-12-23",
  name: "Notion",
  website: "https://www.notion.so/profile/integrations",
  category: "Docs & Knowledge",
  supportsOAuth: true,
  summary: {
    oneLiner:
      "A public OAuth integration works as soon as you add a redirect URI, with no review. Pick 'Any workspace' at creation (it can't be changed later), and know that users choose which pages your agent can see.",
    tier: 1,
    activeEffort: "20–40 min",
    approvalWait: "None · 5–10 business days if you want a Marketplace listing",
    topBlocker: "Installation scope is permanent, and the agent only sees pages users explicitly pick",
    confidence: "high",
  },
  paths: [
    { name: "Public integration (any workspace)", scopes: "Capabilities: read/update/insert content", tier: 1, effort: "30 min", wait: "None", what: "OAuth works immediately. Marketplace submission isn't required.", evidence: "sourced", sourceUrl: AUTH },
    { name: "Marketplace listing", scopes: "Same", tier: 3, effort: "Half a day for the listing", wait: "5–10 business days", what: "Notion security review before the listing goes live.", evidence: "sourced", sourceUrl: MKT },
  ],
  prerequisites: [
    { item: "Workspace owner role in a Notion workspace", owner: "human", evidence: "sourced", sourceUrl: PUB },
    { item: "HTTPS redirect URI", owner: "agent", evidence: "sourced", sourceUrl: PUB },
  ],
  steps: [
    { title: "Create a new connection in the developer portal", detail: "Set 'Installable in' to Any workspace. This can't be changed after creation, and scoped (selected-workspace) integrations can't be listed.", owner: "human", link: "https://www.notion.so/profile/integrations", evidence: "sourced", sourceUrl: PUB },
    { title: "Add redirect URIs and capabilities", detail: "Choose only the content capabilities you need.", owner: "human", link: null, evidence: "sourced", sourceUrl: PUB },
    { title: "Implement OAuth with the page picker", detail: "Users choose pages and databases during auth. If they abandon the flow after clicking Allow, the connection gets no pages.", owner: "agent", link: null, evidence: "sourced", sourceUrl: AUTH },
    { title: "Store and refresh tokens", detail: "Exchange the refresh token at /v1/oauth/token (grant_type=refresh_token, HTTP Basic auth). Store the new refresh token each time.", owner: "agent", link: null, evidence: "sourced", sourceUrl: AUTH },
    { title: "(Optional) Submit a Marketplace listing", detail: "Only for 'Any workspace' integrations. Notion reviews every listing.", owner: "human", link: null, evidence: "sourced", sourceUrl: MKT },
  ],
  review: {
    required: "Not required to use OAuth. Required only for a Notion Marketplace listing.",
    process: ["Submit listing", "Notion security review", "Email response"],
    timeline: "5–10 business days for listing review",
    cost: "Free",
    rejectionReasons: [{ reason: "Listing criteria are in Notion's external best-practices guide (not reviewed here)", fix: "Read the gallery best-practices guide before submitting" }],
  },
  nuances: [
    { title: "Per-user page access", detail: "Only the authorizing user can share pages with the connection. Each teammate authorizes separately.", evidence: "sourced", sourceUrl: AUTH },
    { title: "Rate limits", detail: "180 requests/min per connection (600 on Business/Enterprise), plus a shared per-workspace limit. Handle 429 with Retry-After.", evidence: "sourced", sourceUrl: LIMITS },
    { title: "Authorize URL redirects to the install screen", detail: "Our probe of api.notion.com/v1/oauth/authorize redirected to app.notion.com/install-integration.", evidence: "tested", sourceUrl: null },
  ],
  agentCan: ["Implement the OAuth flow and token refresh", "Explain the page-picker model to your users in onboarding copy", "Add 429 backoff handling"],
  youMust: ["Be a workspace owner and create the connection", "Choose the installation scope correctly at creation"],
  managedApp: "A managed Notion app works well. Users still pick pages either way. Bring your own app for your brand on the consent screen or a Marketplace listing.",
  uncertainties: ["Access token lifetime isn't stated on the pages we read", "Exact Marketplace listing requirements (external guide not reviewed)"],
  sources: [
    { title: "Authorization", url: AUTH },
    { title: "Public integrations overview", url: PUB },
    { title: "Marketplace listing", url: MKT },
    { title: "Request limits", url: LIMITS },
  ],
  probes: [
    { what: "GET api.notion.com/v1/oauth/authorize?client_id=fake", result: "302 → app.notion.com/install-integration", date: "2026-12-23" },
    { what: "GET notion.so/profile/integrations", result: "307 → app.notion.com/profile/integrations (sign-in required)", date: "2026-12-23" },
  ],
  verification: [
    { claim: "Public integrations need Notion review", before: "Yes", finding: "Only for a Marketplace listing; OAuth works without review", status: "corrected", sourceUrl: AUTH },
    { claim: "Rate limit ~3 req/s", before: "3 req/s", finding: "Confirmed: 180/min, 600/min on Business/Enterprise", status: "confirmed", sourceUrl: LIMITS },
    { claim: "Public integrations require privacy policy, terms, and support email", before: "Required", finding: "Not listed on the pages we read", status: "unverifiable", sourceUrl: PUB },
  ],
};
