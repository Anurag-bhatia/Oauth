import type { Guide } from "@/lib/schema";

const V = "https://support.google.com/cloud/answer/13463073";
const RESTRICTED = "https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification";
const SENSITIVE = "https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification";
const AUDIENCE = "https://support.google.com/cloud/answer/15549945";
const UNVERIFIED = "https://support.google.com/cloud/answer/7454865";
const GMAIL_SCOPES = "https://developers.google.com/workspace/gmail/api/auth/scopes";
const CASA = "https://support.google.com/cloud/answer/13465431";
const BRANDING = "https://support.google.com/cloud/answer/10311615";

export const google: Guide = {
  slug: "google",
  origin: "curated",
  updatedAt: "2026-12-23",
  name: "Google (Gmail, Calendar, Drive)",
  website: "https://console.cloud.google.com",
  category: "Email & Calendar",
  supportsOAuth: true,
  summary: {
    oneLiner:
      "Sign-in is quick, but reading Gmail means restricted-scope verification plus a yearly third-party security assessment (CASA). Plan for several weeks to months, and start early.",
    tier: 3,
    activeEffort: "2–4 h setup · 1–3 days of verification prep",
    approvalWait: "Minutes (sign-in) · up to 10 days (sensitive) · several weeks or more (restricted)",
    topBlocker: "Restricted Gmail scopes (e.g. gmail.readonly) require a CASA security assessment before you go public",
    confidence: "high",
  },
  paths: [
    {
      name: "Sign-in only",
      scopes: "openid, email, profile",
      tier: 1,
      effort: "~30 min",
      wait: "None (brand verification optional, usually minutes)",
      what: "No data-access verification. Brand verification only if you want your name and logo on the consent screen.",
      evidence: "sourced",
      sourceUrl: V,
    },
    {
      name: "Calendar / send-only mail (sensitive)",
      scopes: "calendar.events, gmail.send",
      tier: 3,
      effort: "1–2 days prep",
      wait: "Up to ~10 days",
      what: "Sensitive-scope verification: verified domain, public homepage, privacy policy, demo video, and a justification for each scope.",
      evidence: "sourced",
      sourceUrl: SENSITIVE,
    },
    {
      name: "Read or modify Gmail (restricted)",
      scopes: "gmail.readonly, gmail.modify, gmail.compose, gmail.metadata",
      tier: 3,
      effort: "Several days prep + assessment work",
      wait: "Several weeks or more, then annual re-assessment",
      what: "Restricted-scope verification plus a CASA security assessment by a Google-approved assessor if data touches your servers.",
      evidence: "sourced",
      sourceUrl: RESTRICTED,
    },
    {
      name: "Internal to your Workspace org",
      scopes: "Any",
      tier: 1,
      effort: "~30 min",
      wait: "None",
      what: "The 'Internal' audience skips verification but works only for users in your own Workspace org. Useless for a multi-customer agent.",
      evidence: "sourced",
      sourceUrl: RESTRICTED,
    },
  ],
  prerequisites: [
    { item: "Google Cloud project (free; you need a Google account)", owner: "human", evidence: "sourced", sourceUrl: V },
    { item: "A domain you own, verified in Google Search Console by a project Owner or Editor", owner: "human", evidence: "sourced", sourceUrl: RESTRICTED },
    { item: "A public homepage on that domain that describes the app (not just a login page)", owner: "both", evidence: "sourced", sourceUrl: BRANDING },
    { item: "A privacy policy on the same domain that discloses how you use Google user data", owner: "both", evidence: "sourced", sourceUrl: RESTRICTED },
    { item: "Unlisted YouTube demo video showing the consent flow and each scope in use (sensitive/restricted only)", owner: "human", evidence: "sourced", sourceUrl: SENSITIVE },
  ],
  steps: [
    {
      title: "Create a Google Cloud project and enable the APIs you need",
      detail: "Enable the Gmail, Calendar, or Drive API in the API Library. The console requires sign-in.",
      owner: "human",
      link: "https://console.cloud.google.com/projectcreate",
      evidence: "tested",
      sourceUrl: null,
    },
    {
      title: "Configure branding and audience (the OAuth consent screen)",
      detail:
        "Set app name, support email, homepage, privacy policy, and authorized domains. Choose External audience. Don't use Google product names in your app name (e.g. 'Gmail for Android' is rejected).",
      owner: "human",
      link: "https://console.cloud.google.com/auth/branding",
      evidence: "sourced",
      sourceUrl: BRANDING,
    },
    {
      title: "Create an OAuth client (Web application) and add redirect URIs",
      detail: "Copy the client ID and secret into your integration platform or code. Changing redirect URIs after verification can trigger re-verification.",
      owner: "human",
      link: "https://console.cloud.google.com/auth/clients",
      evidence: "sourced",
      sourceUrl: UNVERIFIED,
    },
    {
      title: "Build and test in Testing mode",
      detail:
        "Add up to 100 test users. Their authorizations and refresh tokens expire after 7 days (except sign-in-only scopes), so expect re-consent during development.",
      owner: "both",
      link: "https://console.cloud.google.com/auth/audience",
      evidence: "sourced",
      sourceUrl: AUDIENCE,
    },
    {
      title: "Draft verification materials",
      detail:
        "Per-scope justifications (and why narrower scopes won't work), demo video script, privacy policy language. An agent can draft all of these from your product description.",
      owner: "agent",
      link: null,
      evidence: "inferred",
      sourceUrl: null,
    },
    {
      title: "Submit brand verification, then data-access verification",
      detail: "Your brand must be verified and published before you can request data-access verification. Branding can't be edited while review is in progress.",
      owner: "human",
      link: "https://console.cloud.google.com/auth/verification",
      evidence: "sourced",
      sourceUrl: BRANDING,
    },
    {
      title: "Restricted scopes only: complete a CASA security assessment",
      detail:
        "Google's Trust & Safety team contacts you when it's time. You work with a Google-approved assessor (CASA, based on OWASP ASVS) and get a Letter of Validation. Repeat every 12 months.",
      owner: "human",
      link: "https://appdefensealliance.dev/casa",
      evidence: "sourced",
      sourceUrl: CASA,
    },
  ],
  review: {
    required:
      "Required for any sensitive or restricted scope on an External app. Not required for sign-in-only scopes, Internal apps, or Testing mode (up to 100 test users).",
    process: [
      "Brand verification (automated; usually minutes, Google also cites 2–3 business days)",
      "Sensitive-scope review (up to ~10 days)",
      "Restricted-scope review (can take several weeks)",
      "CASA security assessment with an approved assessor (restricted scopes with server-side data access)",
      "Annual re-verification and re-assessment for restricted scopes",
    ],
    timeline: "Minutes for brand only, about 10 days for sensitive, several weeks to months for restricted with CASA",
    cost: "Google charges nothing for verification. CASA assessor fees are not published by Google; developers commonly report paying assessors (unverified).",
    rejectionReasons: [
      { reason: "Homepage is just a login page or doesn't describe the app", fix: "Publish a public landing page on your verified domain explaining what the app does with Google data" },
      { reason: "Privacy policy on a different domain, or doesn't match the consent-screen link", fix: "Host it on the homepage domain and use the identical URL in both places" },
      { reason: "Requesting broader scopes than needed (e.g. full mail access just to send)", fix: "Use the narrowest scope (gmail.send instead of mail.google.com) and justify why narrower won't work" },
      { reason: "Demo video missing required elements or set to Private", fix: "Unlisted video showing the consent screen with your app name, the client ID in the URL bar, and each scope in use" },
      { reason: "Code requests scopes not declared on the consent screen", fix: "Keep the requested scopes identical to what's configured" },
    ],
  },
  nuances: [
    { title: "100-user cap for unverified apps", detail: "Unverified apps requesting sensitive scopes are capped at 100 new users for the lifetime of the project. The cap can't be reset.", evidence: "sourced", sourceUrl: AUDIENCE },
    { title: "7-day token expiry in Testing", detail: "Test users' refresh tokens expire after 7 days. This often looks like a 'random' auth bug during development.", evidence: "sourced", sourceUrl: AUDIENCE },
    { title: "Which Gmail scopes are restricted", detail: "Restricted: mail.google.com, gmail.readonly, gmail.compose, gmail.insert, gmail.modify, gmail.metadata, gmail.settings.*. Sensitive: gmail.send. Non-sensitive: gmail.labels.", evidence: "sourced", sourceUrl: GMAIL_SCOPES },
    { title: "Unknown client IDs fail with invalid_client", detail: "Our probe of the authorize endpoint with a fake client ID redirected to an error page: 'invalid_client: The OAuth client was not found.' Check that the client ID matches exactly.", evidence: "tested", sourceUrl: null },
  ],
  agentCan: [
    "Pick the narrowest scope set for your use case and flag restricted scopes",
    "Draft scope justifications, privacy-policy sections, and a demo-video script",
    "Pre-check your homepage and privacy policy against Google's requirements",
    "Probe the OAuth endpoints and discovery document to confirm configuration",
  ],
  youMust: [
    "Sign in to Google Cloud Console (no public API for creating consent screens)",
    "Verify domain ownership in Search Console",
    "Record and upload the demo video",
    "Submit verification and answer reviewer emails",
    "Contract and complete the CASA assessment (restricted scopes)",
  ],
  managedApp:
    "A managed Google app works well for prototyping and sign-in. For Gmail read access, users see the platform's name on the consent screen and you rely on its verification. Bring your own app once you need your brand, or scopes the managed app hasn't been verified for.",
  uncertainties: [
    "CASA assessment cost: Google doesn't publish it; it varies by assessor and tier",
    "Real-world restricted-scope timelines vary widely; Google says only 'several weeks'",
    "Google uses both 'Letter of Assessment' and 'Letter of Validation' for the CASA outcome",
  ],
  sources: [
    { title: "OAuth App Verification Help Center", url: V },
    { title: "Restricted scope verification", url: RESTRICTED },
    { title: "Sensitive scope verification", url: SENSITIVE },
    { title: "Manage App Audience (testing limits, user cap)", url: AUDIENCE },
    { title: "Gmail API scopes", url: GMAIL_SCOPES },
    { title: "Security Assessment (CASA)", url: CASA },
    { title: "Manage OAuth App Branding", url: BRANDING },
  ],
  probes: [
    { what: "GET console.cloud.google.com/auth/clients", result: "302 → accounts.google.com/ServiceLogin (login wall: a human must sign in)", date: "2026-12-23" },
    { what: "GET accounts.google.com/o/oauth2/v2/auth with a fake client_id", result: "302 → error page, authError decodes to 'invalid_client: The OAuth client was not found.'", date: "2026-12-23" },
    { what: "GET accounts.google.com/.well-known/openid-configuration", result: "200; token endpoint oauth2.googleapis.com/token; scopes_supported: openid, email, profile", date: "2026-12-23" },
  ],
  verification: [
    { claim: "Unverified-app user cap", before: "100 users", finding: "Confirmed: 100 new users over the project's lifetime, can't be reset", status: "confirmed", sourceUrl: AUDIENCE },
    { claim: "Sensitive-scope review time", before: "'A few weeks'", finding: "Google says it 'can take up to 10 days'", status: "corrected", sourceUrl: SENSITIVE },
    { claim: "Brand verification time", before: "2–3 business days", finding: "Pages disagree: the branding page says 'usually a few minutes'; the restricted-scope page says 2–3 business days. We show both.", status: "corrected", sourceUrl: BRANDING },
    { claim: "gmail.send is restricted", before: "Restricted", finding: "gmail.send is sensitive, not restricted. Send-only agents avoid CASA.", status: "corrected", sourceUrl: GMAIL_SCOPES },
    { claim: "CASA cost", before: "~$500–$5k/yr", finding: "Not published on any Google page we read", status: "unverifiable", sourceUrl: CASA },
    { claim: "Testing tokens expire in 7 days", before: "7 days", finding: "Confirmed, with an exception for sign-in-only scopes", status: "confirmed", sourceUrl: AUDIENCE },
  ],
};
