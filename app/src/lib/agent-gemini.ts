import { GoogleGenAI, type Content, type FunctionDeclaration, type Part } from "@google/genai";
import { z } from "zod";
import { slugify } from "@/data/library";
import { COMPOSE_BRIEF, RESEARCH_BRIEF, fetchPage, probe, type AgentEvent } from "./agent-core";
import { GuideSchema, type Guide, type Probe } from "./schema";

// Free-tier friendly path. Google Search grounding isn't free on current Gemini models,
// so the agent researches with its own fetch_page tool: it starts from URLs it knows
// (official docs, the provider homepage) and follows the "relevant links" each page returns.
const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.8-flash";

const TOOLS: FunctionDeclaration[] = [
  {
    name: "fetch_page",
    description:
      "Fetch a public https web page and return its readable text plus links that look like developer/OAuth docs. Use it to read official docs, developer portals, and review policies. Follow the returned links to navigate.",
    parametersJsonSchema: {
      type: "object",
      properties: { url: { type: "string", description: "Public https URL" } },
      required: ["url"],
    },
  },
  {
    name: "probe_endpoint",
    description:
      "Send one HTTPS GET without following redirects. Returns status, redirect target, page title, and key JSON fields. Use it to test login walls, authorize-endpoint behavior, and OIDC discovery documents.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        url: { type: "string", description: "Public https URL" },
        purpose: { type: "string", description: "What this probe checks" },
      },
      required: ["url", "purpose"],
    },
  },
];

const RESEARCH_SYSTEM = `${RESEARCH_BRIEF}

You have no search engine. Navigate like a person: start from official URLs you know (developer docs, the developer portal, the OAuth/authorization docs page, app review or marketplace guidelines) or from the provider's homepage, then follow the "Relevant links" that fetch_page returns. If a URL 404s, try the homepage or a parent docs page. Read roughly 5–10 pages.`;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// The free tier has low per-minute limits; back off and retry instead of failing the run.
async function withRetry<T>(fn: () => Promise<T>, emit: (e: AgentEvent) => void): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (e) {
      const msg = (e as Error).message ?? "";
      const status = (e as { status?: number }).status;
      const retryable = status === 429 || status === 503 || /429|RESOURCE_EXHAUSTED|UNAVAILABLE|overloaded/i.test(msg);
      if (!retryable || attempt >= 4) throw e;
      emit({ type: "status", message: `Free-tier rate limit reached. Waiting ${15 * attempt}s, then continuing…` });
      await sleep(15_000 * attempt);
    }
  }
}

// Gemini sometimes returns numbers as strings or omits nullable fields; normalize before validating.
function normalize(raw: unknown): unknown {
  const fix = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(fix);
    if (v && typeof v === "object") {
      const o = Object.fromEntries(Object.entries(v).map(([k, val]) => [k, fix(val)]));
      if ("tier" in o && typeof o.tier === "string") o.tier = Number(o.tier);
      if ("evidence" in o && !("sourceUrl" in o)) o.sourceUrl = null;
      if ("title" in o && "detail" in o && "owner" in o && !("link" in o)) o.link = null;
      return o;
    }
    return v;
  };
  return fix(raw);
}

export async function generateGuideGemini(query: string, emit: (e: AgentEvent) => void): Promise<Guide> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY });
  const probes: Probe[] = [];
  const today = new Date().toISOString().slice(0, 10);

  emit({ type: "status", message: "Researching official docs and developer portal…" });

  const contents: Content[] = [{ role: "user", parts: [{ text: `App to investigate: ${query}\nToday's date: ${today}` }] }];
  let notes = "";

  for (let turn = 0; turn < 18; turn++) {
    const res = await withRetry(
      () =>
        ai.models.generateContent({
          model: MODEL,
          contents,
          config: { systemInstruction: RESEARCH_SYSTEM, tools: [{ functionDeclarations: TOOLS }] },
        }),
      emit,
    );
    const calls = res.functionCalls ?? [];
    const modelContent = res.candidates?.[0]?.content;

    if (!calls.length) {
      notes = res.text ?? "";
      break;
    }
    // Send the model's turn back unchanged (it may carry thought signatures).
    if (modelContent) contents.push(modelContent);

    const parts: Part[] = await Promise.all(
      calls.map(async (c) => {
        const args = (c.args ?? {}) as { url?: string; purpose?: string };
        const url = String(args.url ?? "");
        let result: string;
        if (c.name === "fetch_page") {
          emit({ type: "fetch", url });
          result = await fetchPage(url);
        } else if (c.name === "probe_endpoint") {
          result = await probe(url);
          probes.push({ what: `${args.purpose ?? "Probe"}: GET ${url}`, result, date: today });
          emit({ type: "probe", url, result });
        } else {
          result = `unknown tool ${c.name}`;
        }
        return { functionResponse: { id: c.id, name: c.name, response: { result } } };
      }),
    );
    contents.push({ role: "user", parts });
  }
  if (!notes) throw new Error("Research did not finish. Try again.");

  emit({ type: "status", message: "Writing the guide and tagging evidence…" });

  const prompt = `App requested: ${query}\n\nProbe log:\n${probes.map((p) => `- ${p.what} → ${p.result}`).join("\n") || "(none)"}\n\nResearch notes:\n${notes}`;
  const jsonSchema = z.toJSONSchema(GuideSchema);

  let text: string | undefined;
  try {
    const res = await withRetry(
      () =>
        ai.models.generateContent({
          model: MODEL,
          contents: prompt,
          config: { systemInstruction: COMPOSE_BRIEF, responseMimeType: "application/json", responseJsonSchema: jsonSchema },
        }),
      emit,
    );
    text = res.text;
  } catch (e) {
    // Some models reject parts of the schema; fall back to schema-in-prompt JSON mode.
    console.warn("[gemini] schema-constrained compose failed, retrying without schema:", (e as Error).message);
    const res = await withRetry(
      () =>
        ai.models.generateContent({
          model: MODEL,
          contents: `${prompt}\n\nReturn ONLY JSON matching this JSON Schema:\n${JSON.stringify(jsonSchema)}`,
          config: { systemInstruction: COMPOSE_BRIEF, responseMimeType: "application/json" },
        }),
      emit,
    );
    text = res.text;
  }

  const parsed = GuideSchema.safeParse(normalize(JSON.parse(text ?? "{}")));
  if (!parsed.success) {
    console.error("[gemini] guide failed validation", parsed.error.issues.slice(0, 5));
    throw new Error("The model returned an incomplete guide. Try again.");
  }
  const content = parsed.data;
  return { ...content, slug: slugify(content.name) || slugify(query), origin: "generated", updatedAt: today, probes };
}
