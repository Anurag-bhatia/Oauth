import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { EvidenceLegend, EvidenceTag, OwnerTag, TierBadge } from "@/components/badges";
import { ShareButtons } from "@/components/share-buttons";
import { TIER_LABEL } from "@/lib/schema";
import { getGuide } from "@/lib/store";

export async function generateMetadata({ params }: PageProps<"/guides/[slug]">): Promise<Metadata> {
  const g = await getGuide((await params).slug);
  return g ? { title: `${g.name} OAuth setup guide · Clearance`, description: g.summary.oneLiner } : {};
}

function Section({ title, children, id }: { title: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="space-y-3">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

export default function GuidePage({ params }: PageProps<"/guides/[slug]">) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-4xl px-4 py-8 text-muted">Loading guide…</div>}>
      <GuideBody params={params} />
    </Suspense>
  );
}

async function GuideBody({ params }: { params: Promise<{ slug: string }> }) {
  const g = await getGuide((await params).slug);
  if (!g) notFound();
  const s = g.summary;
  const slackSummary = `*${g.name} OAuth app:* ${TIER_LABEL[s.tier]} (T${s.tier}). Effort: ${s.activeEffort}. Wait: ${s.approvalWait}. Main blocker: ${s.topBlocker}.`;

  return (
    <article className="mx-auto max-w-4xl px-4 py-8 space-y-10">
      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <span>{g.category}</span>·
          <span>{g.origin === "curated" ? "Verified guide (researched + spot-checked)" : "Agent-generated, not human-reviewed"}</span>·
          <span>Updated {g.updatedAt}</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">{g.name}</h1>
          <TierBadge tier={s.tier} />
        </div>
        {!g.supportsOAuth && (
          <p className="rounded-lg border border-t4/40 bg-t4/10 p-3 text-sm">
            This app doesn&apos;t appear to offer public OAuth for third-party developers. See the summary for alternatives.
          </p>
        )}
        <p className="text-lg max-w-3xl">{s.oneLiner}</p>
        <ShareButtons summary={slackSummary} />
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          ["Difficulty", TIER_LABEL[s.tier]],
          ["Hands-on effort", s.activeEffort],
          ["Waiting on provider", s.approvalWait],
          ["Confidence", s.confidence[0].toUpperCase() + s.confidence.slice(1)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-line bg-panel p-4">
            <div className="text-xs uppercase tracking-wide text-muted">{k}</div>
            <div className="mt-1 font-medium text-sm">{v}</div>
          </div>
        ))}
        <div className="sm:col-span-2 lg:col-span-4 rounded-xl border border-t3/40 bg-t3/5 p-4">
          <div className="text-xs uppercase tracking-wide text-t3">Most likely blocker</div>
          <div className="mt-1 text-sm">{s.topBlocker}</div>
        </div>
      </div>

      <Section title="Your path depends on what you need">
        <p className="text-sm text-muted">Scopes and audience change the difficulty. Find the row that matches your agent.</p>
        <div className="overflow-x-auto rounded-xl border border-line bg-panel">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-muted border-b border-line">
              <tr>
                <th className="p-3">Use case</th>
                <th className="p-3">Difficulty</th>
                <th className="p-3">Effort</th>
                <th className="p-3">Wait</th>
                <th className="p-3">What applies</th>
              </tr>
            </thead>
            <tbody>
              {g.paths.map((p) => (
                <tr key={p.name} className="border-b border-line last:border-0 align-top">
                  <td className="p-3">
                    <div className="font-medium">{p.name}</div>
                    <div className="font-mono text-xs text-muted">{p.scopes}</div>
                  </td>
                  <td className="p-3"><TierBadge tier={p.tier} compact /></td>
                  <td className="p-3 whitespace-nowrap">{p.effort}</td>
                  <td className="p-3">{p.wait}</td>
                  <td className="p-3">
                    {p.what} <EvidenceTag evidence={p.evidence} url={p.sourceUrl} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-line bg-panel p-4">
          <h3 className="font-semibold mb-2">🤖 What an agent can do for you</h3>
          <ul className="list-disc pl-5 text-sm space-y-1">{g.agentCan.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
        <div className="rounded-xl border border-line bg-panel p-4">
          <h3 className="font-semibold mb-2">👤 Where you take over</h3>
          <ul className="list-disc pl-5 text-sm space-y-1">{g.youMust.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      </div>

      <Section title="Before you start">
        <ul className="space-y-2">
          {g.prerequisites.map((p) => (
            <li key={p.item} className="flex flex-wrap items-baseline gap-2 text-sm">
              <span>☐ {p.item}</span> <OwnerTag owner={p.owner} /> <EvidenceTag evidence={p.evidence} url={p.sourceUrl} />
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Step by step">
        <ol className="space-y-3">
          {g.steps.map((st, i) => (
            <li key={st.title} className="rounded-xl border border-line bg-panel p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                <span className="font-medium">{st.title}</span>
                <OwnerTag owner={st.owner} />
                <EvidenceTag evidence={st.evidence} url={st.sourceUrl} />
              </div>
              <p className="mt-1.5 text-sm text-muted">{st.detail}</p>
              {st.link && (
                <a href={st.link} target="_blank" rel="noreferrer" className="mt-1.5 inline-block text-xs text-accent hover:underline break-all">
                  Open {st.link.replace(/^https?:\/\//, "").split("?")[0]} ↗
                </a>
              )}
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Review & approval">
        <div className="rounded-xl border border-line bg-panel p-4 space-y-3 text-sm">
          <p>{g.review.required}</p>
          {g.review.process.length > 0 && (
            <ol className="list-decimal pl-5 space-y-1">{g.review.process.map((x) => <li key={x}>{x}</li>)}</ol>
          )}
          <div className="grid sm:grid-cols-2 gap-3 pt-1">
            <div><span className="text-muted">Timeline: </span>{g.review.timeline}</div>
            <div><span className="text-muted">Cost: </span>{g.review.cost}</div>
          </div>
        </div>
        {g.review.rejectionReasons.length > 0 && (
          <>
            <h3 className="font-semibold pt-2">If you get blocked</h3>
            <div className="overflow-x-auto rounded-xl border border-line bg-panel">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-muted border-b border-line">
                  <tr><th className="p-3">Common reason</th><th className="p-3">How to recover</th></tr>
                </thead>
                <tbody>
                  {g.review.rejectionReasons.map((r) => (
                    <tr key={r.reason} className="border-b border-line last:border-0 align-top">
                      <td className="p-3">{r.reason}</td><td className="p-3">{r.fix}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Section>

      <Section title="Nuances that bite">
        <ul className="space-y-3">
          {g.nuances.map((n) => (
            <li key={n.title} className="text-sm">
              <span className="font-medium">{n.title}.</span> {n.detail} <EvidenceTag evidence={n.evidence} url={n.sourceUrl} />
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Managed app or your own?">
        <p className="text-sm">{g.managedApp}</p>
      </Section>

      <Section title="Evidence" id="evidence">
        <EvidenceLegend />
        {g.probes.length > 0 && (
          <div className="rounded-xl border border-line bg-panel p-4">
            <h3 className="font-semibold text-sm mb-2">🧪 Live probes the agent ran</h3>
            <ul className="space-y-1.5 font-mono text-xs">
              {g.probes.map((p, i) => (
                <li key={i}>
                  <span className="text-muted">[{p.date}]</span> {p.what}
                  <div className="pl-4 text-muted break-all">→ {p.result}</div>
                </li>
              ))}
            </ul>
          </div>
        )}
        {g.verification && g.verification.length > 0 && (
          <div className="overflow-x-auto rounded-xl border border-line bg-panel">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-muted border-b border-line">
                <tr><th className="p-3">Claim checked</th><th className="p-3">Initial belief</th><th className="p-3">What the source showed</th><th className="p-3">Result</th></tr>
              </thead>
              <tbody>
                {g.verification.map((v) => (
                  <tr key={v.claim} className="border-b border-line last:border-0 align-top">
                    <td className="p-3">{v.claim}</td>
                    <td className="p-3 text-muted">{v.before}</td>
                    <td className="p-3">
                      {v.finding}{" "}
                      {v.sourceUrl && <a className="text-accent" href={v.sourceUrl} target="_blank" rel="noreferrer">↗</a>}
                    </td>
                    <td className="p-3">
                      <span className={v.status === "confirmed" ? "text-t1" : v.status === "corrected" ? "text-t3" : "text-t4"}>
                        {v.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {g.uncertainties.length > 0 && (
          <div className="rounded-xl border border-t2/40 bg-t2/5 p-4">
            <h3 className="font-semibold text-sm mb-2">Still uncertain</h3>
            <ul className="list-disc pl-5 text-sm space-y-1">{g.uncertainties.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
        )}
        <div>
          <h3 className="font-semibold text-sm mb-2">Sources</h3>
          <ul className="text-sm space-y-1">
            {g.sources.map((src) => (
              <li key={src.url}>
                <a className="text-accent hover:underline break-all" href={src.url} target="_blank" rel="noreferrer">{src.title}</a>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <footer className="no-print border-t border-line pt-6 text-sm text-muted flex flex-wrap gap-4 justify-between">
        <Link href="/" className="hover:text-ink">← Back to library</Link>
        {g.origin === "generated" && (
          <Link href={`/generate?q=${encodeURIComponent(g.name)}`} className="hover:text-ink">Regenerate with fresh research ↻</Link>
        )}
      </footer>
    </article>
  );
}
