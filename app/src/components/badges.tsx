import { TIER_LABEL, type Evidence, type Owner, type Tier } from "@/lib/schema";

const TIER_TEXT: Record<Tier, string> = { 1: "text-t1", 2: "text-t2", 3: "text-t3", 4: "text-t4" };
const TIER_BG: Record<Tier, string> = { 1: "bg-t1", 2: "bg-t2", 3: "bg-t3", 4: "bg-t4" };

// Four bars filled up to the tier: reads as "how hard" at a glance.
export function DifficultyMeter({ tier, label = true }: { tier: Tier; label?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap" title={`Difficulty ${tier} of 4: ${TIER_LABEL[tier]}`}>
      <span className="flex gap-0.5" aria-hidden>
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={`h-3 w-1.5 rounded-sm ${i <= tier ? TIER_BG[tier] : "bg-line"}`} />
        ))}
      </span>
      {label && <span className={`text-sm font-medium ${TIER_TEXT[tier]}`}>{TIER_LABEL[tier]}</span>}
      <span className="sr-only">Difficulty {tier} of 4</span>
    </span>
  );
}

const EVIDENCE: Record<Evidence, { label: string; dot: string; tip: string }> = {
  tested: { label: "Tested", dot: "bg-t1", tip: "An agent probed this directly" },
  sourced: { label: "Source", dot: "bg-accent", tip: "Stated on an official provider page" },
  inferred: { label: "Inferred", dot: "bg-t2", tip: "Reasoned from sources, not stated outright" },
  unverified: { label: "Unverified", dot: "bg-t4", tip: "Could not confirm" },
};

// Quiet inline marker; links to the source when there is one.
export function EvidenceTag({ evidence, url }: { evidence: Evidence; url?: string | null }) {
  const e = EVIDENCE[evidence];
  const inner = (
    <>
      <span className={`h-1.5 w-1.5 rounded-full ${e.dot}`} />
      {e.label}
      {url && " ↗"}
    </>
  );
  const cls = "inline-flex items-center gap-1 text-[11px] text-muted whitespace-nowrap align-middle";
  return url ? (
    <a href={url} target="_blank" rel="noreferrer" title={e.tip} className={`${cls} hover:text-accent`}>
      {inner}
    </a>
  ) : (
    <span title={e.tip} className={cls}>
      {inner}
    </span>
  );
}

export function OwnerTag({ owner }: { owner: Owner }) {
  const map = {
    agent: ["Agent can do", "bg-accent/10 text-accent"],
    human: ["You", "bg-ink/5 text-ink"],
    both: ["You + agent", "bg-t2/10 text-t2"],
  } as const;
  const [label, cls] = map[owner];
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${cls}`}>{label}</span>;
}

export function EvidenceLegend() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1">
      {(Object.keys(EVIDENCE) as Evidence[]).map((k) => (
        <span key={k} className="inline-flex items-center gap-1.5 text-xs text-muted">
          <span className={`h-1.5 w-1.5 rounded-full ${EVIDENCE[k].dot}`} />
          <b className="font-medium text-ink">{EVIDENCE[k].label}</b> {EVIDENCE[k].tip.toLowerCase()}
        </span>
      ))}
    </div>
  );
}
