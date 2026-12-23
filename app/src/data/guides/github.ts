import type { Guide } from "@/lib/schema";

const CREATE = "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app";
const DIFF = "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/differences-between-github-apps-and-oauth-apps";
const AUTH = "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps";
const ORG = "https://docs.github.com/en/organizations/managing-oauth-access-to-your-organizations-data/about-oauth-app-access-restrictions";

export const github: Guide = {
  slug: "github",
  origin: "curated",
  updatedAt: "2026-12-23",
  name: "GitHub",
  website: "https://github.com/settings/developers",
  category: "Developer tools",
  supportsOAuth: true,
  summary: {
    oneLiner:
      "About 10 minutes and no review. The surprise comes later: organizations restrict OAuth apps by default, so an org owner must approve your app before it can see private org repos.",
    tier: 1,
    activeEffort: "10–15 min",
    approvalWait: "None (per-org owner approval may be needed)",
    topBlocker: "OAuth app access restrictions are on by default for new orgs",
    confidence: "high",
  },
  paths: [
    { name: "Personal repos / public data", scopes: "read:user, repo", tier: 1, effort: "10 min", wait: "None", what: "Register and go. No review.", evidence: "sourced", sourceUrl: CREATE },
    { name: "Organization repos", scopes: "repo, read:org", tier: 2, effort: "10 min + owner outreach", wait: "Until each org owner approves", what: "Members can request access; an org owner must approve.", evidence: "sourced", sourceUrl: ORG },
  ],
  prerequisites: [
    { item: "A GitHub account (personal, or an org where you're an admin)", owner: "human", evidence: "sourced", sourceUrl: CREATE },
    { item: "A homepage URL and callback URL", owner: "agent", evidence: "sourced", sourceUrl: CREATE },
  ],
  steps: [
    { title: "Decide: OAuth App or GitHub App", detail: "GitHub generally prefers GitHub Apps (fine-grained permissions, per-repo install). Use an OAuth App when you need to act broadly as the user or on enterprise-level resources.", owner: "agent", link: null, evidence: "sourced", sourceUrl: DIFF },
    { title: "Register the OAuth App", detail: "Settings → Developer settings → OAuth Apps → New OAuth App. Name, homepage URL, and up to 10 callback URLs. Leave 'Expire user access tokens' on.", owner: "human", link: "https://github.com/settings/applications/new", evidence: "sourced", sourceUrl: CREATE },
    { title: "Generate a client secret", detail: "Copy the client ID and secret into your integration. Only put public information in the app's name and description.", owner: "human", link: null, evidence: "sourced", sourceUrl: CREATE },
    { title: "Handle 8-hour tokens and refresh", detail: "Access tokens expire after 8 hours; refresh tokens after 6 months unused. From Jan 5, 2027, new apps only get expiring tokens.", owner: "agent", link: null, evidence: "sourced", sourceUrl: AUTH },
    { title: "Plan for org approval", detail: "Tell users in orgs to request approval during authorization. Prepare a short note for org owners on what you access and why.", owner: "both", link: null, evidence: "sourced", sourceUrl: ORG },
  ],
  review: {
    required: "No GitHub review. Org owners individually approve OAuth apps when access restrictions are on (the default for new orgs).",
    process: ["User authorizes and requests org access", "Org owner gets a notification and approves or denies"],
    timeline: "Instant registration; org approval depends on the owner",
    cost: "Free",
    rejectionReasons: [{ reason: "Org owner denies or ignores the request", fix: "Offer a GitHub App with narrower, per-repo permissions, which owners approve more easily" }],
  },
  nuances: [
    { title: "Expiring tokens are now the default", detail: "User tokens expire after 8 hours unless you opt out. Starting Jan 5, 2027, newly registered apps can't opt out.", evidence: "sourced", sourceUrl: AUTH },
    { title: "Rate limit follows the user", detail: "OAuth tokens use the user's 5,000 requests/hour.", evidence: "sourced", sourceUrl: DIFF },
    { title: "100 OAuth apps per owner", detail: "A user or org can own up to 100 OAuth apps.", evidence: "sourced", sourceUrl: CREATE },
    { title: "App creation needs sign-in", detail: "Our probe of github.com/settings/applications/new redirected to /login.", evidence: "tested", sourceUrl: null },
  ],
  agentCan: ["Recommend OAuth App vs GitHub App for your use case", "Pick minimal scopes", "Implement the token refresh flow", "Draft the org-owner approval note"],
  youMust: ["Sign in and register the app", "Store the client secret safely", "Get org owners to approve"],
  managedApp: "A managed GitHub app is fine for most agents. Bring your own when org owners want to see your company name in the approval request.",
  uncertainties: ["How many target orgs keep OAuth restrictions on (varies by customer)"],
  sources: [
    { title: "Creating an OAuth app", url: CREATE },
    { title: "GitHub Apps vs OAuth apps", url: DIFF },
    { title: "Authorizing OAuth apps", url: AUTH },
    { title: "OAuth app access restrictions", url: ORG },
  ],
  probes: [
    { what: "GET github.com/settings/applications/new", result: "302 → github.com/login (human sign-in required)", date: "2026-12-23" },
    { what: "GET github.com/login/oauth/authorize?client_id=fake", result: "302 → login page (client validated after sign-in)", date: "2026-12-23" },
  ],
  verification: [
    { claim: "Only one callback URL per OAuth app", before: "1 callback URL", finding: "Up to 10 callback URLs", status: "corrected", sourceUrl: CREATE },
    { claim: "OAuth app tokens never expire", before: "Never expire", finding: "8-hour expiry by default; mandatory for new apps from Jan 5, 2027", status: "corrected", sourceUrl: AUTH },
    { claim: "No review to register", before: "None", finding: "Confirmed; org-level owner approval is separate", status: "confirmed", sourceUrl: CREATE },
  ],
};
