import type { Guide } from "@/lib/schema";

const ACCESS = "https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access";
const FLOW = "https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow";
const OIDC = "https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2";
const SHARE = "https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/share-on-linkedin";
const MKT = "https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access";

export const linkedin: Guide = {
  slug: "linkedin",
  origin: "curated",
  updatedAt: "2026-12-23",
  name: "LinkedIn",
  website: "https://www.linkedin.com/developers/apps",
  category: "Social",
  supportsOAuth: true,
  summary: {
    oneLiner:
      "Sign-in and posting as the user are self-serve. Almost anything else (company pages, analytics, ads, Sales Navigator) needs LinkedIn's partner approval, which has no fixed timeline and may never come. Tokens last 60 days with no refresh for most apps.",
    tier: 4,
    activeEffort: "30 min (self-serve) · days of application work (partner APIs)",
    approvalWait: "None (self-serve) · no fixed timeline, case by case (restricted APIs)",
    topBlocker: "Partner programs gate most useful data; programmatic refresh tokens are limited to some partners",
    confidence: "medium",
  },
  paths: [
    { name: "Sign in with LinkedIn (OIDC)", scopes: "openid, profile, email", tier: 1, effort: "30 min", wait: "None", what: "Open to all developers.", evidence: "sourced", sourceUrl: OIDC },
    { name: "Post on behalf of a member", scopes: "w_member_social", tier: 1, effort: "30 min", wait: "None", what: "Self-serve 'Share on LinkedIn' product. 150 posts/day per member.", evidence: "sourced", sourceUrl: SHARE },
    { name: "Company pages, comments, analytics", scopes: "r_organization_social, w_organization_social, rw_organization_admin", tier: 4, effort: "Days (application + build in Development tier)", wait: "Case by case, no fixed timeline", what: "Community Management API: Development tier is limited (500 calls/app/day), and Standard tier needs a review.", evidence: "sourced", sourceUrl: MKT },
    { name: "Ads, Sales Navigator, Talent", scopes: "r_ads, r_sales_nav_*, ...", tier: 4, effort: "Weeks", wait: "Partner selection at LinkedIn's discretion", what: "Partner programs. LinkedIn may decline even if you meet the requirements.", evidence: "sourced", sourceUrl: ACCESS },
  ],
  prerequisites: [
    { item: "A LinkedIn account and a developer app", owner: "human", evidence: "sourced", sourceUrl: ACCESS },
    { item: "A LinkedIn Company Page to associate with the app (commonly required at creation)", owner: "human", evidence: "inferred", sourceUrl: null },
    { item: "Absolute HTTPS redirect URLs, no '#'", owner: "agent", evidence: "sourced", sourceUrl: FLOW },
  ],
  steps: [
    { title: "Create the app in the Developer Portal", detail: "Then add products on the Products tab. Self-serve products are granted immediately.", owner: "human", link: "https://www.linkedin.com/developers/apps/new", evidence: "sourced", sourceUrl: ACCESS },
    { title: "Add 'Sign In with LinkedIn using OpenID Connect' and/or 'Share on LinkedIn'", detail: "Scopes: openid profile email / w_member_social. Requesting a scope you don't have returns 'Invalid scope'.", owner: "human", link: null, evidence: "sourced", sourceUrl: OIDC },
    { title: "Implement the 3-legged flow; plan for 60-day tokens", detail: "Access tokens last 60 days. Without partner refresh tokens, send the user through auth again (consent is skipped if they're still logged in).", owner: "agent", link: null, evidence: "sourced", sourceUrl: FLOW },
    { title: "For restricted APIs: apply through the Developer Portal", detail: "Describe your use case precisely. Build within Development-tier limits, then request Standard tier.", owner: "human", link: null, evidence: "sourced", sourceUrl: MKT },
  ],
  review: {
    required: "Required for Marketing, Community Management (Standard tier), Sales Navigator, Talent, and Compliance (closed). Not required for OIDC sign-in or Share on LinkedIn.",
    process: ["Request the product in the Developer Portal", "LinkedIn evaluates the use case", "Development tier → request Standard tier (support ticket or review form)"],
    timeline: "'Evaluated on a case-by-case basis with no fixed timeline'",
    cost: "Free to apply",
    rejectionReasons: [
      { reason: "Use case outside LinkedIn's priorities (e.g. scraping or reading member data)", fix: "Narrow to an allowed use case such as posting or managing pages the member administers" },
      { reason: "Selected at LinkedIn's discretion; meeting requirements doesn't guarantee approval", fix: "Design a fallback product that works on self-serve scopes alone" },
    ],
  },
  nuances: [
    { title: "No long-lived tokens", detail: "'LinkedIn does not generate long-lived access tokens.' Refresh tokens are only for a limited set of partners.", evidence: "sourced", sourceUrl: FLOW },
    { title: "Changing scopes invalidates tokens", detail: "Requesting a different scope set invalidates previously issued tokens.", evidence: "sourced", sourceUrl: FLOW },
    { title: "Sign-in isn't identity verification", detail: "LinkedIn says OIDC sign-in 'does not verify user identities and should not be marketed as such.'", evidence: "sourced", sourceUrl: OIDC },
    { title: "Marketing API version sunset", detail: "Marketing API version 202601 sunsets Jan 15, 2027. Pin a newer version.", evidence: "sourced", sourceUrl: MKT },
  ],
  agentCan: ["Tell you whether your use case fits self-serve scopes", "Draft a partner-program application", "Implement 60-day token handling and re-auth prompts"],
  youMust: ["Create the app and own the Company Page", "Apply for restricted products and talk to LinkedIn", "Accept that approval may not come, and plan around it"],
  managedApp: "A managed LinkedIn app helps only if it already holds the products you need. Restricted products are granted per app, so check before relying on one.",
  uncertainties: ["Company Page requirement at app creation: widely reported, not stated on the pages we fetched", "Real approval rates and timelines for partner programs"],
  sources: [
    { title: "Getting access to LinkedIn APIs", url: ACCESS },
    { title: "Authorization code flow", url: FLOW },
    { title: "Sign In with LinkedIn (OIDC)", url: OIDC },
    { title: "Share on LinkedIn", url: SHARE },
    { title: "Marketing API access tiers", url: MKT },
  ],
  probes: [
    { what: "GET linkedin.com/oauth/.well-known/openid-configuration", result: "200; scopes_supported: openid, profile, email", date: "2026-12-23" },
    { what: "GET linkedin.com/developers/apps/new", result: "200 (page served; creation requires sign-in)", date: "2026-12-23" },
  ],
  verification: [
    { claim: "Access token lifetime", before: "60 days", finding: "Confirmed: 'all access tokens are issued with a 60-day lifespan'", status: "confirmed", sourceUrl: FLOW },
    { claim: "Refresh tokens available", before: "Yes", finding: "Only for 'a limited set of partners'", status: "corrected", sourceUrl: FLOW },
    { claim: "Partner API approval in ~2–4 weeks", before: "2–4 weeks", finding: "LinkedIn states no fixed timeline", status: "corrected", sourceUrl: MKT },
    { claim: "Company Page required at app creation", before: "Required", finding: "Not stated on the official pages we fetched", status: "unverifiable", sourceUrl: null },
  ],
};
