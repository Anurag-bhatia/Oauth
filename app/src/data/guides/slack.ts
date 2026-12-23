import type { Guide } from "@/lib/schema";

const DIST = "https://docs.slack.dev/distribution/";
const OAUTH = "https://docs.slack.dev/authentication/installing-with-oauth";
const REVIEW = "https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide";
const GUIDE = "https://docs.slack.dev/slack-marketplace/slack-marketplace-app-guidelines-and-requirements";
const RATE = "https://docs.slack.dev/changelog/2025/05/29/rate-limit-changes-for-non-marketplace-apps";
const ROT = "https://docs.slack.dev/authentication/using-token-rotation";

export const slack: Guide = {
  slug: "slack",
  origin: "curated",
  updatedAt: "2026-12-23",
  name: "Slack",
  website: "https://api.slack.com/apps",
  category: "Chat",
  supportsOAuth: true,
  summary: {
    oneLiner:
      "You can create the app and let other workspaces install it the same day, with no review. But unlisted apps have reading message history throttled to 1 request/min, and Marketplace listing needs 10 active workspaces and up to ~10 weeks of review.",
    tier: 2,
    activeEffort: "1–3 h",
    approvalWait: "None to distribute · up to ~10 weeks for a Marketplace listing",
    topBlocker: "Since May 2025, unlisted commercial apps get Tier 1 limits (1 req/min, 15 messages) on conversations.history and conversations.replies",
    confidence: "high",
  },
  paths: [
    {
      name: "Post messages / slash commands (unlisted)",
      scopes: "chat:write, commands",
      tier: 1,
      effort: "1–2 h",
      wait: "None",
      what: "Activate public distribution. No review. Any workspace can install via your OAuth URL (some workspaces require admin approval).",
      evidence: "sourced",
      sourceUrl: DIST,
    },
    {
      name: "Read channel history for an agent (unlisted)",
      scopes: "channels:history, groups:history",
      tier: 2,
      effort: "1–2 h",
      wait: "None, but heavily rate limited",
      what: "Works without review, but new installs since May 29, 2025 get 1 request/min and at most 15 messages per call on history methods.",
      evidence: "sourced",
      sourceUrl: RATE,
    },
    {
      name: "Slack Marketplace listing",
      scopes: "Any (broad *:history and search:read.* get extra scrutiny)",
      tier: 3,
      effort: "1–2 days (video, listing assets, test account)",
      wait: "Up to 10 business days preliminary + up to 10 weeks functional review",
      what: "Requires 10+ active workspaces first. Marketplace apps keep Tier 3 rate limits.",
      evidence: "sourced",
      sourceUrl: REVIEW,
    },
  ],
  prerequisites: [
    { item: "A Slack workspace to develop in (free)", owner: "human", evidence: "sourced", sourceUrl: DIST },
    { item: "HTTPS redirect URL (no '#' fragments)", owner: "agent", evidence: "sourced", sourceUrl: OAUTH },
    { item: "HTTPS endpoints for Events API / interactivity, if used", owner: "agent", evidence: "sourced", sourceUrl: DIST },
    { item: "Marketplace only: privacy policy, public landing page, support that responds within 2 business days", owner: "human", evidence: "sourced", sourceUrl: GUIDE },
  ],
  steps: [
    { title: "Create the app", detail: "Create from scratch or from a manifest. An agent can generate the manifest (scopes, redirect URLs, events) for you to paste in.", owner: "both", link: "https://api.slack.com/apps?new_app=1", evidence: "sourced", sourceUrl: DIST },
    { title: "Add scopes and an HTTPS redirect URL", detail: "Bot scopes go in `scope` (xoxb tokens); user scopes in `user_scope` (xoxp tokens). Request only what you use.", owner: "agent", link: null, evidence: "sourced", sourceUrl: OAUTH },
    { title: "Decide on token rotation now", detail: "Tokens never expire by default. With rotation on they expire every 12 hours. Rotation can't be turned off once enabled.", owner: "human", link: null, evidence: "sourced", sourceUrl: ROT },
    { title: "Activate public distribution", detail: "Manage Distribution → complete the checklist → Activate Public Distribution. You get an 'Add to Slack' button and a shareable install URL.", owner: "human", link: null, evidence: "sourced", sourceUrl: DIST },
    { title: "Install into a second workspace and test", detail: "Test the full OAuth install and uninstall on a workspace that isn't your dev workspace.", owner: "both", link: null, evidence: "sourced", sourceUrl: REVIEW },
    { title: "(Optional) Submit to the Marketplace once you have 10 active workspaces", detail: "Demo video (install → use → uninstall, no code on screen), listing images 1600×1000, test credentials for reviewers.", owner: "human", link: null, evidence: "sourced", sourceUrl: REVIEW },
  ],
  review: {
    required:
      "Not required to distribute to other workspaces. Slack says commercially distributed apps 'should' be listed in the Marketplace, and unlisted apps get reduced rate limits on history methods.",
    process: [
      "Meet the minimum: installed on 10+ active workspaces (active = used in the past 28 days)",
      "Automated checks on submission",
      "Preliminary review (up to 10 business days)",
      "Functional review (up to 10 weeks for new apps, 6 weeks for updates)",
    ],
    timeline: "Same day if unlisted · roughly 2–3 months for a Marketplace listing",
    cost: "Free",
    rejectionReasons: [
      { reason: "Fewer than 10 active workspaces", fix: "Grow installs through your own distribution first; you're blocked from submitting until then" },
      { reason: "Requesting scopes 'for future use' or broad *:history without a clear need", fix: "Trim scopes to what the current features use; explain each history scope" },
      { reason: "Reviewers can't test the app", fix: "Provide working test credentials. Reviewers can't access any Slack workspace you create" },
      { reason: "Beta or unfinished app", fix: "Submit only a production-ready app with a public landing page and support channel" },
    ],
  },
  nuances: [
    { title: "History rate limits for unlisted apps", detail: "conversations.history and conversations.replies dropped to Tier 1 (1 req/min, limit max 15) for new installs of unlisted commercial apps after May 29, 2025. Existing installs and internal apps are unaffected.", evidence: "sourced", sourceUrl: RATE },
    { title: "Token rotation is one-way", detail: "Once enabled it can't be disabled. Persist every new refresh token; each is single-use.", evidence: "sourced", sourceUrl: ROT },
    { title: "Admin approval in some workspaces", detail: "Enterprise and locked-down workspaces may require an admin to approve your app before install.", evidence: "sourced", sourceUrl: DIST },
    { title: "The app console is publicly reachable", detail: "Our probe of api.slack.com/apps returned 200 (no redirect). Creating an app still needs a signed-in Slack account.", evidence: "tested", sourceUrl: null },
  ],
  agentCan: [
    "Generate a Slack app manifest with the right scopes, redirect URLs, and events",
    "Tell you whether your use case hits the history rate limits",
    "Draft Marketplace listing copy, privacy policy, and the demo-video script",
    "Walk through install/uninstall tests and report problems",
  ],
  youMust: [
    "Sign in and create the app (or paste the manifest)",
    "Activate public distribution",
    "Get 10 real workspaces using it before Marketplace submission",
    "Record the demo video and own the reviewer conversation",
  ],
  managedApp:
    "A managed Slack app is fine for posting messages and prototypes. If your agent reads history at scale, check whether the managed app is Marketplace-listed (Tier 3 limits). If it isn't, an unlisted app of your own hits the same 1 req/min wall.",
  uncertainties: [
    "Actual Marketplace review times; Slack says they vary with volume",
    "Exact items on the 'Activate Public Distribution' checklist (not listed in the docs)",
  ],
  sources: [
    { title: "Distributing your app", url: DIST },
    { title: "Installing with OAuth", url: OAUTH },
    { title: "Marketplace review guide", url: REVIEW },
    { title: "Marketplace guidelines", url: GUIDE },
    { title: "Rate limit changes for non-Marketplace apps (May 2025)", url: RATE },
    { title: "Token rotation", url: ROT },
  ],
  probes: [
    { what: "GET api.slack.com/apps", result: "200: console page served (app creation still needs sign-in)", date: "2026-12-23" },
    { what: "GET slack.com/.well-known/openid-configuration", result: "200; authorize slack.com/openid/connect/authorize; scopes openid, profile, email", date: "2026-12-23" },
  ],
  verification: [
    { claim: "Marketplace review needed to install in other workspaces", before: "Yes", finding: "No. Public distribution works without review; the Marketplace is optional but affects rate limits", status: "corrected", sourceUrl: DIST },
    { claim: "Marketplace review time", before: "'A few weeks'", finding: "Up to 10 business days preliminary + up to 10 weeks functional review", status: "corrected", sourceUrl: REVIEW },
    { claim: "Minimum installs before submitting", before: "Unknown", finding: "10 active workspaces, enforced at submission", status: "confirmed", sourceUrl: REVIEW },
    { claim: "Slack tokens expire", before: "12 hours", finding: "Only with token rotation enabled; default tokens don't expire", status: "corrected", sourceUrl: ROT },
  ],
};
