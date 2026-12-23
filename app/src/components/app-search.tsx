"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { Tier } from "@/lib/schema";
import { DifficultyMeter } from "./badges";

export type SearchItem = {
  name: string;
  category: string;
  slug: string;
  status: "curated" | "generated" | "none";
  tier?: Tier;
  effort?: string;
  wait?: string;
};

const first = (s?: string) => s?.split("·")[0].trim();

// One box for everything: filters the library; if the app has no guide, offers to generate one.
export function AppSearch({ items }: { items: SearchItem[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const query = q.trim().toLowerCase();

  const cats = useMemo(() => ["All", ...Array.from(new Set(items.map((i) => i.category))).sort()], [items]);
  const order = { curated: 0, generated: 1, none: 2 };
  const shown = items
    .filter((i) => (cat === "All" || i.category === cat) && (!query || i.name.toLowerCase().includes(query)))
    .sort((a, b) => order[a.status] - order[b.status] || a.name.localeCompare(b.name));
  const exact = items.some((i) => i.name.toLowerCase() === query || i.slug === query);
  const href = (i: SearchItem) => (i.status === "none" ? `/generate?q=${encodeURIComponent(i.name)}` : `/guides/${i.slug}`);

  return (
    <div className="space-y-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!query) return;
          const top = shown[0];
          router.push(top && top.name.toLowerCase().includes(query) && shown.length === 1 ? href(top) : `/generate?q=${encodeURIComponent(q.trim())}`);
        }}
        className="relative"
      >
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search an app, or type any name or website…"
          aria-label="Search apps"
          className="w-full rounded-xl border border-line bg-panel pl-11 pr-4 py-4 text-base outline-none focus:border-accent shadow-sm"
        />
        <svg className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <circle cx="9" cy="9" r="6" />
          <path d="m14 14 4 4" strokeLinecap="round" />
        </svg>
      </form>

      <div className="flex items-center justify-between gap-3 text-xs text-muted">
        <span>
          {query ? `${shown.length} match${shown.length === 1 ? "" : "es"}` : `${items.filter((i) => i.status !== "none").length} guides ready · ${items.length} apps`}
        </span>
        <select
          value={cat}
          onChange={(e) => setCat(e.target.value)}
          aria-label="Filter by category"
          className="rounded-md border border-line bg-panel px-2 py-1 text-xs text-ink"
        >
          {cats.map((c) => (
            <option key={c} value={c}>{c === "All" ? "All categories" : c}</option>
          ))}
        </select>
      </div>

      <ul className="rounded-xl border border-line bg-panel divide-y divide-line overflow-hidden">
        {shown.map((i) => (
          <li key={i.slug}>
            <Link href={href(i)} className="flex items-center gap-3 px-4 py-3 hover:bg-bg">
              <span className="min-w-0 flex-1">
                <span className="block font-medium truncate">{i.name}</span>
                <span className="block text-xs text-muted truncate">
                  {i.category}
                  {i.effort && ` · ${first(i.effort)} work · ${first(i.wait)} wait`}
                </span>
              </span>
              {i.tier ? (
                <span className="hidden sm:block"><DifficultyMeter tier={i.tier} /></span>
              ) : null}
              {i.tier && <span className="sm:hidden"><DifficultyMeter tier={i.tier} label={false} /></span>}
              <span className={`shrink-0 w-20 text-right text-xs ${i.status === "none" ? "text-muted" : "text-accent"}`}>
                {i.status === "curated" ? "Verified" : i.status === "generated" ? "Generated" : "Generate →"}
              </span>
            </Link>
          </li>
        ))}
        {query && !exact && (
          <li>
            <Link href={`/generate?q=${encodeURIComponent(q.trim())}`} className={`flex items-center justify-between gap-3 px-4 py-3 ${shown.length ? "hover:bg-bg" : "bg-accent/5 hover:bg-accent/10"}`}>
              <span>
                <span className="font-medium">{shown.length ? "Not it? " : ""}Generate a guide for &ldquo;{q.trim()}&rdquo;</span>
                <span className="block text-xs text-muted">An agent researches it live (1–3 min)</span>
              </span>
              <span className="text-accent text-sm font-medium">Generate →</span>
            </Link>
          </li>
        )}
        {shown.length === 0 && !query && <li className="px-4 py-6 text-sm text-muted">No apps in this category.</li>}
      </ul>
    </div>
  );
}
