"use client";

import { useSyncExternalStore } from "react";

type Theme = "light" | "dark";
const KEY = "clearance:theme";
const EVENT = "clearance:theme";

// Runs before paint (inlined in <head>) so a saved choice never flashes the wrong theme.
export const themeInitScript = `try{var t=localStorage.getItem("${KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

const media = () => window.matchMedia("(prefers-color-scheme: dark)");

function subscribe(cb: () => void) {
  const m = media();
  m.addEventListener("change", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    m.removeEventListener("change", cb);
    window.removeEventListener(EVENT, cb);
  };
}

function current(): Theme {
  const set = document.documentElement.dataset.theme;
  if (set === "light" || set === "dark") return set;
  return media().matches ? "dark" : "light";
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, current, () => null);
  const isDark = theme === "dark";

  const toggle = () => {
    const next: Theme = isDark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* storage unavailable: choice lasts for this page only */
    }
    window.dispatchEvent(new Event(EVENT));
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Dark theme"
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={toggle}
      className="relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border border-line bg-panel transition-colors hover:border-muted"
    >
      <span
        className={`absolute top-0.5 flex h-5.5 w-5.5 items-center justify-center rounded-full bg-ink text-bg transition-transform ${
          isDark ? "translate-x-[22px]" : "translate-x-0.5"
        } ${theme === null ? "opacity-0" : ""}`}
        aria-hidden
      >
        {isDark ? (
          <svg viewBox="0 0 20 20" className="h-3 w-3" fill="currentColor">
            <path d="M17 12.5A7.5 7.5 0 0 1 7.5 3a7.5 7.5 0 1 0 9.5 9.5Z" />
          </svg>
        ) : (
          <svg viewBox="0 0 20 20" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="10" cy="10" r="3.5" />
            <path d="M10 1.5v2M10 16.5v2M1.5 10h2M16.5 10h2M4 4l1.4 1.4M14.6 14.6 16 16M4 16l1.4-1.4M14.6 5.4 16 4" />
          </svg>
        )}
      </span>
    </button>
  );
}
