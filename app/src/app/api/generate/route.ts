import { generateGuide } from "@/lib/agent";
import type { AgentEvent } from "@/lib/agent-core";
import { generateGuideGemini } from "@/lib/agent-gemini";
import { saveGuide } from "@/lib/store";

export const maxDuration = 300;

// Streams agent progress as newline-delimited JSON, ending with {type:"done", slug}.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const query = typeof body?.query === "string" ? body.query.trim().slice(0, 200) : "";
  if (!query) return Response.json({ error: "Enter an app name or website" }, { status: 400 });
  // Free Gemini key wins if present; otherwise Anthropic.
  const useGemini = Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY);
  const useAnthropic = Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
  if (!useGemini && !useAnthropic) {
    return Response.json({ error: "Live generation isn't set up on this server yet (add a free GEMINI_API_KEY or an ANTHROPIC_API_KEY). The verified guides still work." }, { status: 500 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      // If the viewer disconnects, keep researching and save the guide anyway; just stop streaming.
      let open = true;
      const emit = (e: AgentEvent) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
        } catch {
          open = false;
        }
      };
      try {
        const guide = useGemini ? await generateGuideGemini(query, emit) : await generateGuide(query, emit);
        await saveGuide(guide);
        emit({ type: "done", slug: guide.slug });
      } catch (e) {
        console.error("[generate]", e);
        emit({ type: "error", message: (e as Error).message || "Generation failed" });
      } finally {
        if (open) controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}
