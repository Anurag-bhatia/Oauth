import { github } from "./guides/github";
import { google } from "./guides/google";
import { linkedin } from "./guides/linkedin";
import { microsoft } from "./guides/microsoft";
import { notion } from "./guides/notion";
import { slack } from "./guides/slack";
import type { Guide } from "@/lib/schema";

export const curated: Record<string, Guide> = Object.fromEntries(
  [google, slack, microsoft, github, notion, linkedin].map((g) => [g.slug, g]),
);

// The target library: 100 apps that support OAuth. Curated guides exist for a few;
// the rest are generated on demand by the research agent.
const APPS: [name: string, category: string][] = [
  ["Google (Gmail, Calendar, Drive)", "Email & Calendar"], ["Microsoft 365 (Outlook, Teams, OneDrive)", "Email & Calendar"],
  ["Slack", "Chat"], ["GitHub", "Developer tools"], ["Notion", "Docs & Knowledge"], ["LinkedIn", "Social"],
  ["Salesforce", "CRM"], ["HubSpot", "CRM"], ["Pipedrive", "CRM"], ["Zoho CRM", "CRM"], ["Attio", "CRM"], ["Close", "CRM"],
  ["Jira", "Project management"], ["Confluence", "Docs & Knowledge"], ["Asana", "Project management"], ["Linear", "Project management"],
  ["Trello", "Project management"], ["monday.com", "Project management"], ["ClickUp", "Project management"], ["Airtable", "Databases"],
  ["Smartsheet", "Project management"], ["Basecamp", "Project management"], ["Wrike", "Project management"], ["Todoist", "Productivity"],
  ["GitLab", "Developer tools"], ["Bitbucket", "Developer tools"], ["Vercel", "Developer tools"], ["Figma", "Design"], ["Canva", "Design"],
  ["Miro", "Design"], ["Dropbox", "Files"], ["Box", "Files"], ["Zoom", "Meetings"], ["Calendly", "Meetings"], ["Webex", "Meetings"],
  ["Discord", "Chat"], ["Intercom", "Support"], ["Zendesk", "Support"], ["Freshdesk", "Support"], ["Help Scout", "Support"], ["Front", "Support"],
  ["Gorgias", "Support"], ["Stripe", "Payments"], ["PayPal", "Payments"], ["Square", "Payments"], ["QuickBooks", "Accounting"], ["Xero", "Accounting"],
  ["FreshBooks", "Accounting"], ["Sage", "Accounting"], ["Shopify", "E-commerce"], ["BigCommerce", "E-commerce"], ["Etsy", "E-commerce"],
  ["eBay", "E-commerce"], ["Amazon Seller Central", "E-commerce"], ["Mailchimp", "Marketing"], ["Klaviyo", "Marketing"], ["Constant Contact", "Marketing"],
  ["Google Ads", "Marketing"], ["Meta (Facebook & Instagram)", "Social"], ["X (Twitter)", "Social"], ["TikTok", "Social"], ["YouTube", "Social"],
  ["Pinterest", "Social"], ["Reddit", "Social"], ["Spotify", "Media"], ["Typeform", "Forms"], ["Jotform", "Forms"], ["SurveyMonkey", "Forms"],
  ["DocuSign", "E-signature"], ["Dropbox Sign", "E-signature"], ["PandaDoc", "E-signature"], ["Gusto", "HR"], ["Rippling", "HR"], ["BambooHR", "HR"],
  ["Workday", "HR"], ["Deel", "HR"], ["Greenhouse", "Recruiting"], ["Lever", "Recruiting"], ["Okta", "Identity"], ["Auth0", "Identity"],
  ["Twilio", "Communications"], ["RingCentral", "Communications"], ["Aircall", "Communications"], ["Gong", "Sales"], ["Outreach", "Sales"],
  ["Salesloft", "Sales"], ["Apollo", "Sales"], ["Strava", "Health & Fitness"], ["Fitbit", "Health & Fitness"], ["Oura", "Health & Fitness"],
  ["Evernote", "Docs & Knowledge"], ["Coda", "Docs & Knowledge"], ["Webflow", "Websites"], ["WordPress.com", "Websites"], ["Wix", "Websites"],
  ["Contentful", "Websites"], ["Sentry", "Developer tools"], ["Datadog", "Developer tools"], ["PagerDuty", "Developer tools"], ["Snowflake", "Databases"],
];

export const slugify = (s: string) =>
  s.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const SLUG_OVERRIDES: Record<string, string> = {
  "Google (Gmail, Calendar, Drive)": "google",
  "Microsoft 365 (Outlook, Teams, OneDrive)": "microsoft-365",
};

export const library = APPS.map(([name, category]) => {
  const slug = SLUG_OVERRIDES[name] ?? slugify(name);
  return { name, category, slug, curated: slug in curated };
});
