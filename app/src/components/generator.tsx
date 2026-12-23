"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { AgentEvent } from "@/lib/agent-core";

type Phase = 0 | 1 | 2; // research, probe, write
const PHASES = [
  { title: "Reading official docs", hint: "Developer portal, review policies, limits" },
  { title: "Testing endpoints", hint: "Login walls, authorize endpoint, discovery docs" },
  { title: "Writing the guide", hint: "Tagging every claim with its evidence" },
];

type LogLine = { text: string; sub?: string };

function describe(e: AgentEvent): LogLine | null {
  switch (e.type) {
    case "search": return { text: `Searched “${e.query}”` };
    case "fetch": return { text: "Read page", sub: e.url };
    case "probe": return { text: `Probed ${e.url}`, sub: e.result };
    case "note": return { text: e.message };
    case "status": return { text: e.message };
    default: return null;
  }
}

export function Generator({ initialQuery = "", autoStart = false }: { initialQuery?: string; autoStart?: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [state, setState] = useState<"idle" | "running" | "error" | "done">("idle");
  const [phase, setPhase] = useState<Phase>(0);
  const [counts, setCounts] = useState({ searches: 0, pages: 0, probes: 0 });
  const [latest, setLatest] = useState("");
  const [log, setLog] = useState<LogLine[]>([]);
  const [error, setError] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const started = useRef(false);

  async function run(q: string) {
    if (!q.trim() || state === "running") return;
    setState("running");
    setPhase(0);
    setCounts({ searches: 0, pages: 0, probes: 0 });
    setLatest("Starting research…");
    setLog([]);
    setError("");
    setElapsed(0);
    const t0 = Date.now();
    const timer = setInterval(() => setElapsed(Math.round((Date.now() - t0) / 1000)), 1000);
    const fail = (msg: string) => {
      setError(msg);
      setState("error");
    };
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: q }),
      });
      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({ error: res.statusText }));
        return fail(err.error ?? "Request failed");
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
            setState("done");
            router.push(`/guides/${e.slug}`);
            return;
          }
          if (e.type === "error") return fail(e.message);
          if (e.type === "search") setCounts((c) => ({ ...c, searches: c.searches + 1 }));
          if (e.type === "fetch") setCounts((c) => ({ ...c, pages: c.pages + 1 }));
          if (e.type === "probe") {
            setCounts((c) => ({ ...c, probes: c.probes + 1 }));
            setPhase((p) => (p < 1 ? 1 : p));
          }
          if (e.type === "status" && e.message.startsWith("Writing")) setPhase(2);
          const line = describe(e);
          if (line) {
            setLatest(line.text);
            setLog((l) => [...l, line]);
          }
        }
      }
      fail("The connection closed before the guide was ready.");
    } catch (e) {
      fail((e as Error).message);
    } finally {
      clearInterval(timer);
    }
  }

  useEffect(() => {
    if (autoStart && initialQuery && !started.current) {
      started.current = true;
      run(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (state === "idle") {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(query);
        }}
        className="flex flex-col sm:flex-row gap-2"
      >
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="App name or website, e.g. Zoom or xero.com"
          className="flex-1 min-w-0 rounded-xl border border-line bg-panel px-4 py-3 outline-none focus:border-accent"
        />
        <button type="submit" disabled={!query.trim()} className="rounded-xl bg-ink text-bg px-5 py-3 font-medium disabled:opacity-40">
          Generate guide
        </button>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-line bg-panel p-5 space-y-5">
        <div className="flex items-baseline justify-between gap-3">
          <div className="font-medium truncate">{query}</div>
          <div className="text-xs font-mono text-muted shrink-0">{elapsed}s · usually 1–3 min</div>
        </div>

        <ol className="space-y-3">
          {PHASES.map((p, i) => {
            const status = state === "error" && i === phase ? "error" : i < phase || state === "done" ? "done" : i === phase ? "active" : "todo";
            return (
              <li key={p.title} className="flex gap-3">
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                    status === "done" ? "bg-t1 text-white" : status === "active" ? "border-2 border-accent text-accent" : status === "error" ? "bg-t4 text-white" : "border border-line text-muted"
                  }`}
                >
                  {status === "done" ? "✓" : status === "error" ? "!" : i + 1}
                </span>
                <div className="min-w-0">
                  <div className={status === "todo" ? "text-muted" : "font-medium"}>{p.title}</div>
                  <div className="text-xs text-muted">
                    {i === 0 && (counts.searches || counts.pages) ? `${counts.searches} searches · ${counts.pages} pages read` : i === 1 && counts.probes ? `${counts.probes} probes run` : p.hint}
                  </div>
                  {status === "active" && state === "running" && (
                    <div className="mt-1 text-xs text-accent truncate animate-pulse">{latest}</div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        {state === "error" && (
          <div className="rounded-lg bg-t4/10 p-3 text-sm space-y-2">
            <div className="text-t4">{error}</div>
            <button onClick={() => run(query)} className="rounded-lg bg-ink text-bg px-4 py-2 text-sm font-medium">
              Try again
            </button>
          </div>
        )}
      </div>

      {log.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-muted hover:text-ink">Show agent activity ({log.length})</summary>
          <ol className="mt-2 space-y-1.5 rounded-xl border border-line bg-panel p-4 max-h-80 overflow-y-auto">
            {log.map((l, i) => (
              <li key={i}>
                {l.text}
                {l.sub && <span className="block font-mono text-xs text-muted break-all">{l.sub}</span>}
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
