import { TIER_LABEL, type Evidence, type Owner, type Tier } from "@/lib/schema";

const TIER_COLOR: Record<Tier, string> = {
  1: "text-t1 border-t1/40 bg-t1/10",
  2: "text-t2 border-t2/40 bg-t2/10",
  3: "text-t3 border-t3/40 bg-t3/10",
  4: "text-t4 border-t4/40 bg-t4/10",
};

export function TierBadge({ tier, compact }: { tier: Tier; compact?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${TIER_COLOR[tier]}`}>
      <span className="font-mono">T{tier}</span>
      {!compact && <span>{TIER_LABEL[tier]}</span>}
    </span>
  );
}

const EVIDENCE_STYLE: Record<Evidence, { label: string; cls: string; tip: string }> = {
  tested: { label: "Tested", cls: "bg-t1/15 text-t1", tip: "An agent probed this directly" },
  sourced: { label: "Sourced", cls: "bg-accent/15 text-accent", tip: "Stated on an official provider page" },
  inferred: { label: "Inferred", cls: "bg-t2/15 text-t2", tip: "Reasoned from sources, not stated outright" },
  unverified: { label: "Unverified", cls: "bg-t4/15 text-t4", tip: "Could not confirm" },
};

export function EvidenceTag({ evidence, url }: { evidence: Evidence; url?: string | null }) {
  const s = EVIDENCE_STYLE[evidence];
  const tag = (
    <span title={s.tip} className={`inline-block rounded px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide ${s.cls}`}>
      {s.label}
      {url ? " ↗" : ""}
    </span>
  );
  return url ? (
    <a href={url} target="_blank" rel="noreferrer" className="hover:opacity-80">
      {tag}
    </a>
  ) : (
    tag
  );
}

export function OwnerTag({ owner }: { owner: Owner }) {
  const map = { agent: "🤖 Agent", human: "👤 You", both: "🤖+👤 Together" } as const;
  return <span className="text-xs text-muted whitespace-nowrap">{map[owner]}</span>;
}

export function EvidenceLegend() {
  return (
    <div className="flex flex-wrap gap-3 text-xs text-muted">
      {(Object.keys(EVIDENCE_STYLE) as Evidence[]).map((e) => (
        <span key={e} className="flex items-center gap-1.5">
          <EvidenceTag evidence={e} /> {EVIDENCE_STYLE[e].tip}
        </span>
      ))}
    </div>
  );
}
