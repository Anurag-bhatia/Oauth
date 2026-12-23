"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { Evidence, Owner } from "@/lib/schema";
import { EvidenceTag, OwnerTag } from "./badges";

export type ChecklistItem = {
  id: string;
  title: string;
  detail?: string;
  owner: Owner;
  evidence: Evidence;
  sourceUrl: string | null;
  link?: string | null;
};

type Group = { title: string; items: ChecklistItem[] };

const EVENT = "clearance:checklist";
const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
};
const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

// Progress is remembered per guide in this browser only.
export function Checklist({ slug, groups }: { slug: string; groups: Group[] }) {
  const key = `clearance:checklist:${slug}`;
  const raw = useSyncExternalStore(subscribe, () => read(key), () => null);
  const done: Record<string, boolean> = useMemo(() => {
    try {
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }, [raw]);

  const save = (next: Record<string, boolean> | null) => {
    try {
      if (next) localStorage.setItem(key, JSON.stringify(next));
      else localStorage.removeItem(key);
    } catch {
      /* storage unavailable */
    }
    window.dispatchEvent(new Event(EVENT));
  };
  const toggle = (id: string) => save({ ...done, [id]: !done[id] });

  const all = groups.flatMap((g) => g.items);
  const count = all.filter((i) => done[i.id]).length;
  const nextId = all.find((i) => !done[i.id])?.id;
  const offsets = groups.map((_, gi) => groups.slice(0, gi).reduce((sum, g) => sum + g.items.length, 0));

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="h-1.5 flex-1 rounded-full bg-line overflow-hidden">
          <div className="h-full bg-t1 transition-all" style={{ width: `${(count / all.length) * 100}%` }} />
        </div>
        <span className="text-xs text-muted whitespace-nowrap">
          {count} of {all.length} done
        </span>
        {count > 0 && (
          <button className="no-print text-xs text-muted hover:text-ink" onClick={() => save(null)}>
            Reset
          </button>
        )}
      </div>

      {groups.map((g, gi) => (
        <div key={g.title} className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">{g.title}</h3>
          <ol className="rounded-xl border border-line bg-panel divide-y divide-line">
            {g.items.map((item, ii) => {
              const n = offsets[gi] + ii + 1;
              const checked = Boolean(done[item.id]);
              const isNext = item.id === nextId;
              return (
                <li key={item.id} className={`flex gap-3 p-4 ${isNext ? "bg-accent/5" : ""}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(item.id)}
                    aria-label={`Mark "${item.title}" done`}
                    className="mt-1 h-4 w-4 shrink-0 accent-[var(--t1)] cursor-pointer"
                  />
                  <div className={`min-w-0 flex-1 space-y-1 ${checked ? "opacity-50" : ""}`}>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-mono text-xs text-muted">{n}</span>
                      <span className={`font-medium ${checked ? "line-through" : ""}`}>{item.title}</span>
                      {isNext && <span className="text-[11px] font-semibold text-accent">Next</span>}
                    </div>
                    {item.detail && <p className="text-sm text-muted">{item.detail}</p>}
                    <div className="flex flex-wrap items-center gap-3 pt-0.5">
                      <OwnerTag owner={item.owner} />
                      <EvidenceTag evidence={item.evidence} url={item.sourceUrl} />
                      {item.link && (
                        <a href={item.link} target="_blank" rel="noreferrer" className="text-xs text-accent hover:underline">
                          Open console ↗
                        </a>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </div>
  );
}
