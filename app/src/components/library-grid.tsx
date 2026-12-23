"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type Item = { name: string; category: string; slug: string; status: "curated" | "generated" | "none" };

export function LibraryGrid({ items }: { items: Item[] }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const cats = useMemo(() => ["All", ...Array.from(new Set(items.map((i) => i.category))).sort()], [items]);
  const shown = items.filter(
    (i) => (cat === "All" || i.category === cat) && i.name.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Filter 100 apps…"
          className="flex-1 rounded-lg border border-line bg-panel px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <select
          value={cat}
          onChange={(e) => setCat(e.target.value)}
          className="rounded-lg border border-line bg-panel px-3 py-2 text-sm"
        >
          {cats.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
        {shown.map((i) => (
          <li key={i.slug}>
            <Link
              href={i.status === "none" ? `/generate?q=${encodeURIComponent(i.name)}` : `/guides/${i.slug}`}
              className="flex items-center justify-between gap-2 rounded-lg border border-line bg-panel px-3 py-2 text-sm hover:border-accent"
            >
              <span className="min-w-0">
                <span className="block truncate">{i.name}</span>
                <span className="block text-xs text-muted">{i.category}</span>
              </span>
              <span
                className={`shrink-0 text-[10px] uppercase tracking-wide font-semibold ${
                  i.status === "curated" ? "text-t1" : i.status === "generated" ? "text-accent" : "text-muted"
                }`}
              >
                {i.status === "curated" ? "Verified" : i.status === "generated" ? "Generated" : "Generate →"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
