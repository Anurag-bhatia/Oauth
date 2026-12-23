import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { slugify } from "@/data/library";
import { COMPOSE_BRIEF, RESEARCH_BRIEF, probe, type AgentEvent } from "./agent-core";
import { GuideSchema, type Guide, type Probe } from "./schema";

const MODEL = process.env.GUIDE_MODEL ?? "claude-opus-5-5";
const BETAS = ["server-side-fallback-2026-07-01", "thinking-display-updates-2026-08-18"];

export type { AgentEvent } from "./agent-core";

const RESEARCH_SYSTEM = `${RESEARCH_BRIEF}

Work efficiently: roughly 4–8 searches and fetches. Skip pages that fail.`;
const COMPOSE_SYSTEM = COMPOSE_BRIEF;

const probeTool: Anthropic.Beta.BetaTool = {
  name: "probe_endpoint",
  description:
    "Send a single HTTPS GET to a public URL without following redirects. Returns status, redirect target, page title, and for JSON (e.g. OIDC discovery docs) key fields. Use it to test login walls, authorize-endpoint behavior, and discovery documents.",
  input_schema: {
    type: "object",
    properties: {
      url: { type: "string", description: "Public https URL" },
      purpose: { type: "string", description: "What this probe checks" },
    },
    required: ["url", "purpose"],
    additionalProperties: false,
  },
  strict: true,
};

export async function generateGuide(query: string, emit: (e: AgentEvent) => void): Promise<Guide> {
  const client = new Anthropic();
  const probes: Probe[] = [];
  const today = new Date().toISOString().slice(0, 10);

  emit({ type: "status", message: "Researching official docs and developer portal…" });

  const messages: Anthropic.Beta.BetaMessageParam[] = [
    {
      role: "user",
      content: `App to investigate: ${query}\nToday's date: ${today}`,
    },
  ];

  let notes = "";
  for (let turn = 0; turn < 14; turn++) {
    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: 32000,
      betas: BETAS,
      fallbacks: "default",
      thinking: { type: "adaptive", display: "updates" },
      output_config: { effort: "medium" },
      system: RESEARCH_SYSTEM,
      tools: [
        { type: "web_search_20260209", name: "web_search", max_uses: 8 },
        { type: "web_fetch_20260209", name: "web_fetch", max_uses: 10, max_content_tokens: 30000 },
        probeTool,
      ],
      messages,
    });

    stream.on("contentBlock", (block) => {
      if (block.type === "server_tool_use") {
        const input = block.input as { query?: string; url?: string };
        if (block.name === "web_search" && input.query) emit({ type: "search", query: input.query });
        if (block.name === "web_fetch" && input.url) emit({ type: "fetch", url: input.url });
      } else if (block.type === "thinking" && block.thinking.trim()) {
        emit({ type: "note", message: block.thinking.trim().slice(0, 300) });
      }
    });

    const msg = await stream.finalMessage();
    messages.push({ role: "assistant", content: msg.content });

    if (msg.stop_reason === "refusal") throw new Error("The model declined this request.");
    if (msg.stop_reason === "pause_turn") continue;

    const toolUses = msg.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
    if (msg.stop_reason === "tool_use" && toolUses.length) {
      const results = await Promise.all(
        toolUses.map(async (t) => {
          const { url, purpose } = t.input as { url: string; purpose: string };
          const result = await probe(url);
          probes.push({ what: `${purpose}: GET ${url}`, result, date: today });
          emit({ type: "probe", url, result });
          return { type: "tool_result" as const, tool_use_id: t.id, content: result };
        }),
      );
      messages.push({ role: "user", content: results });
      continue;
    }

    notes = msg.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n");
    break;
  }
  if (!notes) throw new Error("Research did not finish. Try again.");

  emit({ type: "status", message: "Writing the guide and tagging evidence…" });

  const parsed = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: betaZodOutputFormat(GuideSchema) },
    system: COMPOSE_SYSTEM,
    messages: [
      {
        role: "user",
        content: `App requested: ${query}\n\nProbe log:\n${probes.map((p) => `- ${p.what} → ${p.result}`).join("\n") || "(none)"}\n\nResearch notes:\n${notes}`,
      },
    ],
  });
  if (parsed.stop_reason === "refusal" || !parsed.parsed_output) {
    throw new Error("Could not compose a guide from the research.");
  }

  const content = parsed.parsed_output;
  return {
    ...content,
    slug: slugify(content.name) || slugify(query),
    origin: "generated",
    updatedAt: today,
    probes,
  };
}
