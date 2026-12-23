import type { Guide } from "@/lib/schema";

const REG = "https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app";
const PV = "https://learn.microsoft.com/en-us/entra/identity-platform/publisher-verification-overview";
const CONSENT = "https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-user-consent";
const PERMS = "https://learn.microsoft.com/en-us/entra/identity-platform/permissions-consent-overview";

export const microsoft: Guide = {
  slug: "microsoft-365",
  origin: "curated",
  updatedAt: "2026-12-23",
  name: "Microsoft 365 (Outlook, Teams, OneDrive)",
  website: "https://entra.microsoft.com",
  category: "Email & Calendar",
  supportsOAuth: true,
  summary: {
    oneLiner:
      "Registering a multi-tenant app takes minutes and there's no app review. The real gate is each customer's tenant: without free publisher verification (which needs a Microsoft partner ID), many orgs' users can't consent, and app-only permissions always need an admin.",
    tier: 2,
    activeEffort: "1–2 h · plus Partner Center setup if you have no partner ID",
    approvalWait: "None from Microsoft · minutes for publisher verification once eligible · per-customer admin consent varies",
    topBlocker: "Customer tenants that block user consent to unverified apps; admin-only permissions",
    confidence: "medium",
  },
  paths: [
    {
      name: "Sign-in + basic profile",
      scopes: "openid, profile, email, User.Read",
      tier: 1,
      effort: "~30 min",
      wait: "None",
      what: "Users can consent to basic sign-in even for unverified apps.",
      evidence: "sourced",
      sourceUrl: PV,
    },
    {
      name: "Delegated mail / calendar access",
      scopes: "Mail.Read, Calendars.ReadWrite, offline_access",
      tier: 2,
      effort: "1–2 h + publisher verification",
      wait: "Depends on each tenant's consent policy",
      what: "Microsoft recommends tenants allow user consent only for verified publishers, so get verified before selling to enterprises.",
      evidence: "sourced",
      sourceUrl: CONSENT,
    },
    {
      name: "App-only (background agent, no signed-in user)",
      scopes: "Mail.Read (application), Files.Read.All (application)",
      tier: 2,
      effort: "1–2 h",
      wait: "An admin in every customer tenant must consent",
      what: "Application permissions can only be granted by an administrator.",
      evidence: "sourced",
      sourceUrl: PERMS,
    },
  ],
  prerequisites: [
    { item: "Microsoft Entra tenant (an Azure account works; the Default Directory is fine)", owner: "human", evidence: "sourced", sourceUrl: REG },
    { item: "Application Developer role or higher", owner: "human", evidence: "sourced", sourceUrl: REG },
    { item: "For publisher verification: a Microsoft AI Cloud Partner Program ID (partner global account)", owner: "human", evidence: "sourced", sourceUrl: PV },
    { item: "A custom domain (not *.onmicrosoft.com) set as the publisher domain, matching your partner-account email", owner: "human", evidence: "sourced", sourceUrl: PV },
  ],
  steps: [
    { title: "Register the app", detail: "Entra ID → App registrations → New registration. Choose 'Multiple Entra ID tenants', or add 'Personal Microsoft accounts' if you need Outlook.com users. This choice is hard to undo cleanly.", owner: "human", link: "https://entra.microsoft.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade", evidence: "sourced", sourceUrl: REG },
    { title: "Add a Web redirect URI and create a client secret or certificate", detail: "Microsoft recommends certificates over secrets. Secrets expire, so put the expiry date in your calendar.", owner: "human", link: null, evidence: "sourced", sourceUrl: "https://learn.microsoft.com/en-us/entra/identity-platform/howto-create-service-principal-portal" },
    { title: "Add Microsoft Graph permissions", detail: "Choose delegated (acts as the user) or application (acts as itself; admin-only). An agent can map your features to the minimal permission set.", owner: "agent", link: null, evidence: "sourced", sourceUrl: PERMS },
    { title: "Set the publisher domain and complete publisher verification", detail: "Enter your partner ID in the app's Branding & properties. Free, and takes minutes if you meet the requirements. You need Application Admin plus Partner Center admin roles, and MFA.", owner: "human", link: null, evidence: "sourced", sourceUrl: PV },
    { title: "Prepare an admin-consent link for customers", detail: "Enterprise customers' IT admins often need to approve your app. Give them a pre-built admin-consent URL and a one-page permissions explainer (an agent can draft it).", owner: "both", link: null, evidence: "inferred", sourceUrl: null },
  ],
  review: {
    required: "Microsoft has no app review for Graph OAuth apps. Publisher verification is optional but strongly recommended for multi-tenant apps.",
    process: [
      "Join the Microsoft AI Cloud Partner Program (if you aren't a member)",
      "Associate your Entra tenant with the partner global account",
      "Set the publisher domain and verify in the app registration",
    ],
    timeline: "'Minutes' once requirements are met; partner enrollment time isn't stated",
    cost: "Free. No license required.",
    rejectionReasons: [
      { reason: "Publisher domain is *.onmicrosoft.com", fix: "Add and DNS-verify a custom domain in your tenant" },
      { reason: "Partner email domain doesn't match the publisher domain", fix: "Use a partner-account email on your verified domain" },
      { reason: "App registered with a personal Microsoft account", fix: "Register under a work or school (Entra) account; personal-account apps can't be verified" },
      { reason: "Using a 'location' partner ID", fix: "Use the partner global account (PGA) ID" },
    ],
  },
  nuances: [
    { title: "Unverified apps blocked from user consent", detail: "Since November 2020, when risk-based step-up consent is enabled, users can't consent to most new unverified multi-tenant apps that request more than basic sign-in.", evidence: "sourced", sourceUrl: PV },
    { title: "Default tenant consent policy", detail: "By default users can consent to permissions that don't require admin consent, but many enterprises restrict this to verified publishers or turn it off entirely.", evidence: "sourced", sourceUrl: CONSENT },
    { title: "Admin portal blocks anonymous requests", detail: "Our probe of entra.microsoft.com returned 403 without a session, so the agent can't create registrations without your signed-in session.", evidence: "tested", sourceUrl: null },
    { title: "offline_access for refresh tokens", detail: "The discovery document lists offline_access; request it to get refresh tokens.", evidence: "tested", sourceUrl: "https://login.microsoftonline.com/common/v2.0/.well-known/openid-configuration" },
  ],
  agentCan: [
    "Map features to the minimal Microsoft Graph permissions (delegated vs application)",
    "Generate the admin-consent URL and a permissions explainer for customer IT",
    "Check your redirect URIs and the discovery document",
    "Draft the publisher-verification checklist from your domain setup",
  ],
  youMust: [
    "Sign in to Entra admin center and register the app",
    "Enroll in the Microsoft AI Cloud Partner Program and link the tenant",
    "Verify your custom domain via DNS",
    "Work with each enterprise customer's admin on consent",
  ],
  managedApp:
    "A managed Microsoft app is usually publisher-verified, which removes the consent warning. Bring your own app when customers' IT teams want to see your company as the publisher, or when you need application permissions they'll grant to you directly.",
  uncertainties: [
    "Maximum client-secret lifetime (not stated on the pages we read)",
    "Whether delegated Mail.Read needs admin consent in a default tenant. The general rule says user-consentable; it's not confirmed for Mail.Read specifically",
    "Time to enroll in the partner program for new companies",
  ],
  sources: [
    { title: "Register an application", url: REG },
    { title: "Publisher verification", url: PV },
    { title: "Configure user consent", url: CONSENT },
    { title: "Permissions and consent overview", url: PERMS },
  ],
  probes: [
    { what: "GET entra.microsoft.com", result: "403 without a session: needs a signed-in admin", date: "2026-12-23" },
    { what: "GET login.microsoftonline.com/common/v2.0/.well-known/openid-configuration", result: "200; scopes_supported include offline_access; multi-tenant issuer {tenantid}", date: "2026-12-23" },
  ],
  verification: [
    { claim: "Publisher verification cost", before: "Unknown / possibly paid", finding: "Free, no license required", status: "corrected", sourceUrl: PV },
    { claim: "Users can't consent to unverified multi-tenant apps", before: "Always blocked", finding: "Blocked only when risk-based step-up consent is enabled; basic sign-in is exempt", status: "corrected", sourceUrl: PV },
    { claim: "Application permissions need admin consent", before: "Yes", finding: "Confirmed: 'Only admin can consent'", status: "confirmed", sourceUrl: PERMS },
    { claim: "Client secret max lifetime 24 months", before: "24 months", finding: "Not stated on the pages read", status: "unverifiable", sourceUrl: null },
  ],
};
