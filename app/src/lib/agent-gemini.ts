import { GoogleGenAI, type Content, type FunctionDeclaration, type GenerateContentParameters, type GenerateContentResponse, type Part } from "@google/genai";
import { z } from "zod";
import { slugify } from "@/data/library";
import { COMPOSE_BRIEF, RESEARCH_BRIEF, fetchPage, probe, type AgentEvent } from "./agent-core";
import { GuideSchema, type Guide, type Probe } from "./schema";

// Free-tier friendly path. Google Search grounding isn't free on current Gemini models,
// so the agent researches with its own fetch_page tool: it starts from URLs it knows
// (official docs, the provider homepage) and follows the "relevant links" each page returns.
//
// Free quotas are small (about 20 requests/day per model per project), so calls fail over
// across models and keys: a model that is out of daily quota is skipped until it resets,
// and an overloaded model gets one quick retry before moving on.
const MODELS = [
  ...(process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : []),
  "gemini-3.8-flash",
  "gemini-4-hydrogen",
  "gemini-helium",
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
].filter((m, i, a) => a.indexOf(m) === i);

// GEMINI_API_KEY may hold several comma-separated keys (separate projects = separate quotas).
const KEYS = (process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY ?? "")
  .split(",")
  .map((k) => k.trim())
  .filter(Boolean);

// key-index:model -> epoch ms when its daily quota resets (kept for the life of the server process)
const exhausted = new Map<string, number>();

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

You have no search engine. Navigate like a person: start from official URLs you know (developer docs, the developer portal, the OAuth/authorization docs page, app review or marketplace guidelines) or from the provider's homepage, then follow the "Relevant links" that fetch_page returns. If a URL 404s, try the homepage or a parent docs page. Read roughly 5–10 pages.
Requests are scarce: in each turn, call fetch_page and probe_endpoint on SEVERAL URLs at once rather than one at a time, and finish within about 5 turns.`;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const errInfo = (e: unknown) => {
  const msg = (e as Error).message ?? "";
  const status = (e as { status?: number }).status ?? Number(msg.match(/"code":\s*(\d+)/)?.[1]);
  const delay = Number(msg.match(/retryDelay"?:\s*"?(\d+(?:\.\d+)?)s/)?.[1] ?? msg.match(/retry in (\d+(?:\.\d+)?)\s*s/i)?.[1] ?? 0);
  return { msg, status, delay, perDay: /PerDay/i.test(msg) || delay > 120 };
};

// Remove thought signatures when history produced by one model is replayed to another.
const stripSignatures = (contents: GenerateContentParameters["contents"]) =>
  Array.isArray(contents)
    ? (contents as Content[]).map((c) => ({ ...c, parts: c.parts?.map((p) => ({ ...p, thoughtSignature: undefined })) }))
    : contents;

// One logical model call with failover across keys × models. Returns the response and which model answered.
async function callGemini(
  params: Omit<GenerateContentParameters, "model">,
  emit: (e: AgentEvent) => void,
): Promise<{ res: GenerateContentResponse; model: string }> {
  const now = Date.now();
  let lastError: unknown;
  let announcedSwitch = false;
  for (const model of MODELS) {
    for (let k = 0; k < KEYS.length; k++) {
      const id = `${k}:${model}`;
      if ((exhausted.get(id) ?? 0) > now) continue;
      const ai = new GoogleGenAI({ apiKey: KEYS[k] });
      let req = { ...params, model };
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          return { res: await ai.models.generateContent(req), model };
        } catch (e) {
          lastError = e;
          const { msg, status, delay, perDay } = errInfo(e);
          if (status === 429 && perDay) {
            exhausted.set(id, now + (delay || 86_400) * 1000);
            break; // next key / model
          }
          if (status === 429 && attempt === 0) {
            const waitS = Math.ceil(Math.min(delay || 10, 60)) + 1;
            emit({ type: "status", message: `Free-tier per-minute limit reached. Waiting ${waitS}s…` });
            await sleep(waitS * 1000);
            continue;
          }
          if ((status === 503 || status === 500) && attempt === 0) {
            await sleep(3000);
            continue;
          }
          if (status === 400 && /thought.?signature/i.test(msg) && attempt < 2) {
            req = { ...req, contents: stripSignatures(req.contents) };
            continue;
          }
          if (status === 404 || status === 429 || status === 503 || status === 500 || status === 400) break;
          throw e;
        }
      }
      if (!announcedSwitch) {
        emit({ type: "status", message: `${model} is busy or out of free quota. Switching to another free model…` });
        announcedSwitch = true;
      }
    }
  }
  console.error("[gemini] all models failed", (lastError as Error)?.message?.slice(0, 300));
  throw new Error("All free Gemini models are busy or out of today's quota. Try again later, add another free key, or use an Anthropic key.");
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
  if (!KEYS.length) throw new Error("GEMINI_API_KEY is not set.");
  const probes: Probe[] = [];
  const today = new Date().toISOString().slice(0, 10);

  emit({ type: "status", message: "Researching official docs and developer portal…" });

  const contents: Content[] = [{ role: "user", parts: [{ text: `App to investigate: ${query}\nToday's date: ${today}` }] }];
  let notes = "";

  for (let turn = 0; turn < 10; turn++) {
    // Last turn: no tools, so the model must write up what it has.
    const final = turn === 9;
    const { res } = await callGemini(
      {
        contents: final ? [...contents, { role: "user", parts: [{ text: "Stop researching now and write your research notes." }] }] : contents,
        config: { systemInstruction: RESEARCH_SYSTEM, ...(final ? {} : { tools: [{ functionDeclarations: TOOLS }] }) },
      },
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
    ({ res: { text } } = await callGemini(
      { contents: prompt, config: { systemInstruction: COMPOSE_BRIEF, responseMimeType: "application/json", responseJsonSchema: jsonSchema } },
      emit,
    ));
  } catch (e) {
    if ((e as Error).message.startsWith("All free Gemini")) throw e;
    // Some models reject parts of the schema; fall back to schema-in-prompt JSON mode.
    console.warn("[gemini] schema-constrained compose failed, retrying without schema:", (e as Error).message);
    ({ res: { text } } = await callGemini(
      {
        contents: `${prompt}\n\nReturn ONLY JSON matching this JSON Schema:\n${JSON.stringify(jsonSchema)}`,
        config: { systemInstruction: COMPOSE_BRIEF, responseMimeType: "application/json" },
      },
      emit,
    ));
  }

  const parsed = GuideSchema.safeParse(normalize(JSON.parse(text ?? "{}")));
  if (!parsed.success) {
    console.error("[gemini] guide failed validation", parsed.error.issues.slice(0, 5));
    throw new Error("The model returned an incomplete guide. Try again.");
  }
  const content = parsed.data;
  return { ...content, slug: slugify(content.name) || slugify(query), origin: "generated", updatedAt: today, probes };
}
