import { generateGuide, type AgentEvent } from "@/lib/agent";
import { saveGuide } from "@/lib/store";

export const maxDuration = 300;

// Streams agent progress as newline-delimited JSON, ending with {type:"done", slug}.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const query = typeof body?.query === "string" ? body.query.trim().slice(0, 200) : "";
  if (!query) return Response.json({ error: "Enter an app name or website" }, { status: 400 });
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    return Response.json({ error: "Live generation isn't set up on this server yet (no Anthropic API key). The verified guides still work." }, { status: 500 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const emit = (e: AgentEvent) => controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      try {
        const guide = await generateGuide(query, emit);
        await saveGuide(guide);
        emit({ type: "done", slug: guide.slug });
      } catch (e) {
        console.error("[generate]", e);
        emit({ type: "error", message: (e as Error).message || "Generation failed" });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}
