"use client";

import { useEffect, useRef, useState } from "react";

// Sticky tab bar that highlights the section currently in view (scroll-spy).
export function SectionTabs({ tabs }: { tabs: readonly (readonly [id: string, label: string])[] }) {
  const [active, setActive] = useState(tabs[0][0]);
  const lock = useRef(false); // ignore scroll updates while a click-scroll is animating
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      if (lock.current) return;
      // Active = last section whose top has passed just below the sticky bar
      const line = 140;
      let current = tabs[0][0];
      for (const [id] of tabs) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      // At the very bottom, the last section wins even if it's short
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) current = tabs[tabs.length - 1][0];
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [tabs]);

  // Keep the active tab visible when the bar scrolls horizontally on small screens
  useEffect(() => {
    bar.current?.querySelector<HTMLElement>(`[data-tab="${active}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [active]);

  const go = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    setActive(id);
    lock.current = true;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    history.replaceState(null, "", `#${id}`);
    setTimeout(() => (lock.current = false), 700);
  };

  return (
    <nav className="no-print sticky top-0 z-10 border-b border-line bg-bg/90 backdrop-blur" aria-label="Guide sections">
      <div ref={bar} role="tablist" className="mx-auto max-w-3xl px-4 flex gap-1 overflow-x-auto text-sm">
        {tabs.map(([id, label]) => {
          const on = id === active;
          return (
            <a
              key={id}
              href={`#${id}`}
              data-tab={id}
              role="tab"
              aria-selected={on}
              aria-current={on ? "location" : undefined}
              onClick={(e) => {
                e.preventDefault();
                go(id);
              }}
              className={`relative shrink-0 px-3 py-3 transition-colors ${on ? "text-ink font-medium" : "text-muted hover:text-ink"}`}
            >
              {label}
              <span className={`absolute inset-x-2 -bottom-px h-0.5 rounded-full transition-colors ${on ? "bg-accent" : "bg-transparent"}`} />
            </a>
          );
        })}
      </div>
    </nav>
  );
}
