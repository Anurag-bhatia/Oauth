"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { AgentEvent } from "@/lib/agent";

type Line = { icon: string; text: string; sub?: string };

function toLine(e: AgentEvent): Line | null {
  switch (e.type) {
    case "status": return { icon: "▸", text: e.message };
    case "search": return { icon: "🔎", text: `Searching: ${e.query}` };
    case "fetch": return { icon: "📄", text: "Reading", sub: e.url };
    case "probe": return { icon: "🧪", text: `Probed ${e.url}`, sub: e.result };
    case "note": return { icon: "💭", text: e.message };
    case "error": return { icon: "⚠️", text: e.message };
    default: return null;
  }
}

export function Generator({ initialQuery = "", autoStart = false }: { initialQuery?: string; autoStart?: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [running, setRunning] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const started = useRef(false);

  async function run(q: string) {
    if (!q.trim() || running) return;
    setRunning(true);
    setLines([]);
    setElapsed(0);
    const t0 = Date.now();
    const timer = setInterval(() => setElapsed(Math.round((Date.now() - t0) / 1000)), 1000);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: q }),
      });
      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({ error: res.statusText }));
        setLines([{ icon: "⚠️", text: err.error ?? "Request failed" }]);
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const parts = buf.split("\n");
        buf = parts.pop() ?? "";
        for (const part of parts) {
          if (!part.trim()) continue;
          const e = JSON.parse(part) as AgentEvent;
          if (e.type === "done") {
            setLines((l) => [...l, { icon: "✅", text: "Guide ready. Opening…" }]);
            router.push(`/guides/${e.slug}`);
            return;
          }
          const line = toLine(e);
          if (line) setLines((l) => [...l, line]);
        }
      }
    } catch (e) {
      setLines((l) => [...l, { icon: "⚠️", text: (e as Error).message }]);
    } finally {
      clearInterval(timer);
      setRunning(false);
    }
  }

  useEffect(() => {
    if (autoStart && initialQuery && !started.current) {
      started.current = true;
      run(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(query);
        }}
        className="flex gap-2"
      >
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="App name or website, e.g. Zoom, xero.com, Strava"
          className="flex-1 min-w-0 rounded-lg border border-line bg-panel px-4 py-3 outline-none focus:border-accent"
          disabled={running}
        />
        <button
          type="submit"
          disabled={running || !query.trim()}
          className="rounded-lg bg-ink text-bg px-5 py-3 font-medium disabled:opacity-50 whitespace-nowrap"
        >
          {running ? `Researching… ${elapsed}s` : "Generate guide"}
        </button>
      </form>
      {lines.length > 0 && (
        <ol className="mt-4 rounded-lg border border-line bg-panel p-4 space-y-2 text-sm max-h-96 overflow-y-auto">
          {lines.map((l, i) => (
            <li key={i} className="flex gap-2">
              <span className="shrink-0">{l.icon}</span>
              <span className="min-w-0">
                {l.text}
                {l.sub && <span className="block font-mono text-xs text-muted break-all">{l.sub}</span>}
              </span>
            </li>
          ))}
          {running && <li className="text-muted animate-pulse">… the agent is working (usually 1–3 minutes)</li>}
        </ol>
      )}
    </div>
  );
}
