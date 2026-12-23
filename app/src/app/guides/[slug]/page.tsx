import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { DifficultyMeter, EvidenceLegend, EvidenceTag } from "@/components/badges";
import { Checklist } from "@/components/checklist";
import { ShareButtons } from "@/components/share-buttons";
import { TIER_LABEL } from "@/lib/schema";
import { getGuide } from "@/lib/store";

export async function generateMetadata({ params }: PageProps<"/guides/[slug]">): Promise<Metadata> {
  const g = await getGuide((await params).slug);
  return g ? { title: `${g.name} OAuth setup guide · Clearance`, description: g.summary.oneLiner } : {};
}

const NAV = [
  ["paths", "Your path"],
  ["checklist", "Checklist"],
  ["blocked", "If you're blocked"],
  ["details", "Details"],
  ["evidence", "Evidence"],
] as const;

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28 space-y-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {intro && <p className="text-sm text-muted mt-1">{intro}</p>}
      </div>
      {children}
    </section>
  );
}

export default function GuidePage({ params }: PageProps<"/guides/[slug]">) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl px-4 py-10 text-muted">Loading guide…</div>}>
      <GuideBody params={params} />
    </Suspense>
  );
}

async function GuideBody({ params }: { params: Promise<{ slug: string }> }) {
  const g = await getGuide((await params).slug);
  if (!g) notFound();
  const s = g.summary;
  const slackSummary = `*${g.name} OAuth app:* ${TIER_LABEL[s.tier]} (${s.tier}/4). Effort: ${s.activeEffort}. Wait: ${s.approvalWait}. Main blocker: ${s.topBlocker}.`;

  return (
    <article>
      {/* Overview */}
      <header className="border-b border-line">
        <div className="mx-auto max-w-3xl px-4 pt-6 pb-8 space-y-5">
          <nav className="no-print text-xs text-muted">
            <Link href="/" className="hover:text-ink">Library</Link> / {g.category}
          </nav>
          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">{g.name}</h1>
            <p className="text-lg leading-relaxed">{s.oneLiner}</p>
          </div>

          {!g.supportsOAuth && (
            <p className="rounded-lg border border-t4/40 bg-t4/10 p-3 text-sm">
              This app doesn&apos;t appear to offer public OAuth for third-party developers.
            </p>
          )}

          <dl className="grid grid-cols-1 sm:grid-cols-3 rounded-xl border border-line bg-panel divide-y sm:divide-y-0 sm:divide-x divide-line">
            <div className="p-4 space-y-1.5">
              <dt className="text-xs text-muted">Difficulty</dt>
              <dd><DifficultyMeter tier={s.tier} /></dd>
            </div>
            <div className="p-4 space-y-1">
              <dt className="text-xs text-muted">Your hands-on time</dt>
              <dd className="text-sm font-medium">{s.activeEffort}</dd>
            </div>
            <div className="p-4 space-y-1">
              <dt className="text-xs text-muted">Waiting on {g.name.split(" (")[0]}</dt>
              <dd className="text-sm font-medium">{s.approvalWait}</dd>
            </div>
          </dl>

          <div className="flex gap-3 rounded-xl border border-t3/30 bg-t3/5 p-4">
            <span className="text-t3" aria-hidden>⚠</span>
            <div className="text-sm">
              <span className="font-medium">Watch out: </span>
              {s.topBlocker}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <ShareButtons summary={slackSummary} />
            <span className="text-xs text-muted">
              {g.origin === "curated" ? "✓ Verified against sources" : "Agent-generated · not human-reviewed"} · {s.confidence} confidence · {g.updatedAt}
            </span>
          </div>
        </div>
      </header>

      {/* In-page navigation */}
      <nav className="no-print sticky top-0 z-10 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto max-w-3xl px-4 flex gap-5 overflow-x-auto text-sm">
          {NAV.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="py-3 shrink-0 text-muted hover:text-ink">{label}</a>
          ))}
        </div>
      </nav>

      <div className="mx-auto max-w-3xl px-4 py-10 space-y-14">
        <Section id="paths" title="Find your path" intro="Difficulty depends on what your agent needs access to. Pick the closest match.">
          <div className="grid gap-3">
            {g.paths.map((p) => (
              <div key={p.name} className="rounded-xl border border-line bg-panel p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-medium">{p.name}</div>
                  <DifficultyMeter tier={p.tier} />
                </div>
                <div className="font-mono text-xs text-muted">{p.scopes}</div>
                <p className="text-sm">{p.what} <EvidenceTag evidence={p.evidence} url={p.sourceUrl} /></p>
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
                  <span>Work: <b className="font-medium text-ink">{p.effort}</b></span>
                  <span>Wait: <b className="font-medium text-ink">{p.wait}</b></span>
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section id="checklist" title="Setup checklist" intro="Tick steps off as you go. Your progress is saved in this browser.">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-line bg-panel p-4">
              <div className="text-sm font-medium mb-2">An agent can</div>
              <ul className="space-y-1.5 text-sm text-muted">{g.agentCan.map((x) => <li key={x}>• {x}</li>)}</ul>
            </div>
            <div className="rounded-xl border border-line bg-panel p-4">
              <div className="text-sm font-medium mb-2">You&apos;ll need to</div>
              <ul className="space-y-1.5 text-sm text-muted">{g.youMust.map((x) => <li key={x}>• {x}</li>)}</ul>
            </div>
          </div>
          <Checklist
            slug={g.slug}
            groups={[
              {
                title: "Before you start",
                items: g.prerequisites.map((p, i) => ({ id: `pre-${i}`, title: p.item, owner: p.owner, evidence: p.evidence, sourceUrl: p.sourceUrl })),
              },
              {
                title: "Steps",
                items: g.steps.map((st, i) => ({ id: `step-${i}`, title: st.title, detail: st.detail, owner: st.owner, evidence: st.evidence, sourceUrl: st.sourceUrl, link: st.link })),
              },
            ]}
          />
        </Section>

        <Section id="blocked" title="Review & if you're blocked">
          <div className="rounded-xl border border-line bg-panel p-4 space-y-3 text-sm">
            <p>{g.review.required}</p>
            {g.review.process.length > 0 && (
              <ol className="space-y-1.5">
                {g.review.process.map((x, i) => (
                  <li key={x} className="flex gap-2"><span className="font-mono text-xs text-muted mt-0.5">{i + 1}</span>{x}</li>
                ))}
              </ol>
            )}
            <div className="flex flex-wrap gap-x-6 gap-y-1 pt-1 text-xs text-muted">
              <span>Timeline: <b className="font-medium text-ink">{g.review.timeline}</b></span>
              <span>Cost: <b className="font-medium text-ink">{g.review.cost}</b></span>
            </div>
          </div>
          {g.review.rejectionReasons.length > 0 && (
            <div className="space-y-2">
              {g.review.rejectionReasons.map((r) => (
                <details key={r.reason} className="group rounded-xl border border-line bg-panel">
                  <summary className="cursor-pointer list-none p-4 flex justify-between gap-3 text-sm font-medium">
                    {r.reason}
                    <span className="text-muted group-open:rotate-45 transition-transform" aria-hidden>+</span>
                  </summary>
                  <p className="px-4 pb-4 -mt-1 text-sm text-muted"><span className="text-t1 font-medium">Fix: </span>{r.fix}</p>
                </details>
              ))}
            </div>
          )}
        </Section>

        <Section id="details" title="Details worth knowing">
          <ul className="space-y-4">
            {g.nuances.map((n) => (
              <li key={n.title} className="text-sm">
                <div className="font-medium">{n.title}</div>
                <p className="text-muted">{n.detail} <EvidenceTag evidence={n.evidence} url={n.sourceUrl} /></p>
              </li>
            ))}
            <li className="text-sm">
              <div className="font-medium">Use a managed OAuth app or bring your own?</div>
              <p className="text-muted">{g.managedApp}</p>
            </li>
          </ul>
        </Section>

        <Section id="evidence" title="Evidence" intro="How we know what this guide says.">
          <EvidenceLegend />
          {g.uncertainties.length > 0 && (
            <div className="rounded-xl border border-t2/30 bg-t2/5 p-4">
              <div className="text-sm font-medium mb-2">Still uncertain</div>
              <ul className="space-y-1 text-sm text-muted">{g.uncertainties.map((x) => <li key={x}>• {x}</li>)}</ul>
            </div>
          )}
          <div className="space-y-2">
            {g.verification && g.verification.length > 0 && (
              <details className="rounded-xl border border-line bg-panel">
                <summary className="cursor-pointer p-4 text-sm font-medium">Claims we checked ({g.verification.length})</summary>
                <ul className="px-4 pb-4 space-y-3">
                  {g.verification.map((v) => (
                    <li key={v.claim} className="text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-[11px] font-semibold uppercase ${v.status === "confirmed" ? "text-t1" : v.status === "corrected" ? "text-t3" : "text-t4"}`}>{v.status}</span>
                        <span className="font-medium">{v.claim}</span>
                      </div>
                      <p className="text-muted">
                        {v.status === "corrected" && <><s>{v.before}</s> → </>}
                        {v.finding}{" "}
                        {v.sourceUrl && <a className="text-accent" href={v.sourceUrl} target="_blank" rel="noreferrer">source ↗</a>}
                      </p>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {g.probes.length > 0 && (
              <details className="rounded-xl border border-line bg-panel">
                <summary className="cursor-pointer p-4 text-sm font-medium">Live probes ({g.probes.length})</summary>
                <ul className="px-4 pb-4 space-y-2 font-mono text-xs">
                  {g.probes.map((p, i) => (
                    <li key={i}>
                      {p.what}
                      <div className="text-muted break-all">→ {p.result}</div>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            <details className="rounded-xl border border-line bg-panel" open>
              <summary className="cursor-pointer p-4 text-sm font-medium">Sources ({g.sources.length})</summary>
              <ul className="px-4 pb-4 space-y-1 text-sm">
                {g.sources.map((src) => (
                  <li key={src.url}><a className="text-accent hover:underline" href={src.url} target="_blank" rel="noreferrer">{src.title} ↗</a></li>
                ))}
              </ul>
            </details>
          </div>
        </Section>

        <footer className="no-print border-t border-line pt-6 text-sm text-muted flex flex-wrap gap-4 justify-between">
          <Link href="/" className="hover:text-ink">← Back to library</Link>
          {g.origin === "generated" && (
            <Link href={`/generate?q=${encodeURIComponent(g.name)}`} className="hover:text-ink">Regenerate with fresh research ↻</Link>
          )}
        </footer>
      </div>
    </article>
  );
}
