"use client";

import { useState } from "react";

export function ShareButtons({ summary }: { summary: string }) {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };
  const btn = "rounded-md border border-line bg-panel px-3 py-1.5 text-xs hover:border-accent";
  return (
    <div className="no-print flex flex-wrap gap-2">
      <button className={btn} onClick={() => copy("link", window.location.href)}>
        {copied === "link" ? "Copied ✓" : "Copy link"}
      </button>
      <button className={btn} onClick={() => copy("summary", `${summary}\n${window.location.href}`)}>
        {copied === "summary" ? "Copied ✓" : "Copy summary for Slack"}
      </button>
      <button className={btn} onClick={() => window.print()}>
        Print / PDF
      </button>
    </div>
  );
}
