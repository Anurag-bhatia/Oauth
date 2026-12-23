import { z } from "zod";

// How we know a claim. Shown next to every claim in a guide.
//  tested     – an agent probed it directly (endpoint response, login wall, discovery doc)
//  sourced    – stated on an official provider page (URL attached)
//  inferred   – reasoned from sources or community reports, not stated outright
//  unverified – could not confirm; treat as a lead, not a fact
export const Evidence = z.enum(["tested", "sourced", "inferred", "unverified"]);
export type Evidence = z.infer<typeof Evidence>;

// Who does the step: an agent (with API/browser access), a human, or both together.
export const Owner = z.enum(["agent", "human", "both"]);
export type Owner = z.infer<typeof Owner>;

// 1 self-serve instant · 2 self-serve with gotchas · 3 review required · 4 partner / business gated
export const Tier = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]);
export type Tier = z.infer<typeof Tier>;

const Claim = {
  evidence: Evidence,
  sourceUrl: z.string().nullable().describe("URL that supports the claim, or null"),
};

export const GuideSchema = z.object({
  name: z.string(),
  website: z.string(),
  category: z.string().describe("e.g. Email & Calendar, Chat, CRM, Dev tools"),
  supportsOAuth: z
    .boolean()
    .describe("false if the app has no public OAuth for third parties (API keys only, etc.)"),
  summary: z.object({
    oneLiner: z
      .string()
      .describe("One sentence a PM could paste into Slack: how hard, how long, main blocker"),
    tier: Tier,
    activeEffort: z.string().describe("Hands-on developer time, e.g. '30 min' or '1–2 days'"),
    approvalWait: z
      .string()
      .describe("Calendar time waiting on the provider, e.g. 'None' or '2–6 weeks'"),
    topBlocker: z.string(),
    confidence: z.enum(["high", "medium", "low"]),
  }),
  paths: z
    .array(
      z.object({
        name: z.string().describe("Use-case path, e.g. 'Sign-in only' or 'Read Gmail'"),
        scopes: z.string().describe("Example scopes for this path"),
        tier: Tier,
        effort: z.string(),
        wait: z.string(),
        what: z.string().describe("What review / gating applies on this path"),
        ...Claim,
      }),
    )
    .describe("Different scope/audience choices that change difficulty. 1–4 entries."),
  prerequisites: z.array(z.object({ item: z.string(), owner: Owner, ...Claim })),
  steps: z.array(
    z.object({
      title: z.string(),
      detail: z.string(),
      owner: Owner,
      link: z.string().nullable().describe("Deep link to the console page, or null"),
      ...Claim,
    }),
  ),
  review: z.object({
    required: z.string().describe("When review is required vs not"),
    process: z.array(z.string()),
    timeline: z.string(),
    cost: z.string(),
    rejectionReasons: z.array(z.object({ reason: z.string(), fix: z.string() })),
  }),
  nuances: z.array(z.object({ title: z.string(), detail: z.string(), ...Claim })),
  agentCan: z.array(z.string()).describe("What an agent can do for the developer"),
  youMust: z.array(z.string()).describe("Where the human must take over and why"),
  managedApp: z
    .string()
    .describe("When a platform's shared/managed OAuth app is enough vs when to bring your own"),
  uncertainties: z.array(z.string()).describe("What remains uncertain or could not be verified"),
  sources: z.array(z.object({ title: z.string(), url: z.string() })),
});

export type GuideContent = z.infer<typeof GuideSchema>;

export type VerificationItem = {
  claim: string;
  before: string; // what we (or the agent / common belief) initially said
  finding: string; // what the source or probe showed
  status: "confirmed" | "corrected" | "unverifiable";
  sourceUrl: string | null;
};

export type Probe = { what: string; result: string; date: string };

export type Guide = GuideContent & {
  slug: string;
  origin: "curated" | "generated";
  updatedAt: string; // ISO date
  probes: Probe[]; // live checks an agent ran
  verification?: VerificationItem[];
};

export const TIER_LABEL: Record<Tier, string> = {
  1: "Self-serve, instant",
  2: "Self-serve, with gotchas",
  3: "Review required",
  4: "Partner / business gated",
};
