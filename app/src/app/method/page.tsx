import Link from "next/link";
import { DifficultyMeter, EvidenceLegend } from "@/components/badges";
import { curated } from "@/data/library";
import { TIER_LABEL, type Tier } from "@/lib/schema";

export const metadata = { title: "Method & evidence · Clearance" };

export default function MethodPage() {
  const guides = Object.values(curated);
  const checks = guides.flatMap((g) => (g.verification ?? []).map((v) => ({ ...v, app: g.name, slug: g.slug })));
  const count = (s: string) => checks.filter((c) => c.status === s).length;
  const probes = guides.reduce((n, g) => n + g.probes.length, 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-12">
      <section className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">Method &amp; evidence</h1>
        <p className="text-muted">
          How the guides are built, what we checked, what we got wrong at first, and what remains uncertain.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">The problem, in one picture</h2>
        <div className="rounded-xl border border-line bg-panel p-4 font-mono text-xs sm:text-sm overflow-x-auto whitespace-pre leading-relaxed">
{`Provider OAuth app   ← registered once by the developer (client ID, secret, scopes, redirect URIs)
      │                 may need provider review before strangers can use it
      ▼
Integration          ← the developer's code / integration platform uses those credentials
      │
      ▼
Connections          ← each end user grants access; one token per user, issued against the app`}
        </div>
        <p className="text-sm">
          Writing OAuth code is the easy part. What hurts is what developers can&apos;t see in advance: review gates that depend on
          scopes, waits that dwarf the hands-on work, partner programs that may never approve you, and rate limits for unreviewed apps.
          So every guide leads with four answers: <b>how hard</b>, <b>hands-on effort vs waiting time</b>, <b>what will block you</b>,
          and <b>what an agent can do vs what you must do</b>.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Difficulty tiers</h2>
        <ul className="space-y-2 text-sm">
          {([1, 2, 3, 4] as Tier[]).map((t) => (
            <li key={t} className="flex items-center gap-3">
              <DifficultyMeter tier={t} label={false} />
              <span>{TIER_LABEL[t]}</span>
              <span className="text-muted">
                {
                  {
                    1: "register and ship today",
                    2: "no review, but limits, admin consent, or org approval to plan around",
                    3: "a provider review or verification stands between you and production",
                    4: "access depends on a partner program or business approval with no guaranteed outcome",
                  }[t]
                }
              </span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted">
          The tier isn&apos;t a property of the provider alone. Google is T1 for sign-in and T3 for reading Gmail, so every guide
          breaks difficulty down by use-case path.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Evidence model</h2>
        <EvidenceLegend />
        <p className="text-sm">
          &quot;Tested&quot; means an agent sent a real request: login-wall checks on developer consoles, authorize endpoints called
          with fake client IDs, OIDC discovery documents. We didn&apos;t create real provider apps or submit reviews. Those need
          signed-in accounts and, for reviews, real products. Anything we couldn&apos;t confirm is listed under &quot;Still uncertain&quot;
          in each guide.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">How the agents work</h2>
        <ol className="list-decimal pl-5 text-sm space-y-2">
          <li><b>Research agent</b> (Claude with server-side web search and fetch): finds the provider&apos;s developer docs, review policies, and limits, preferring official domains. Fetched pages are treated as untrusted data.</li>
          <li><b>Probe tool</b>: a sandboxed HTTPS GET the agent can call (public hosts only, no redirects followed) to test login walls, authorize-endpoint behavior, and discovery docs. Probe results become &quot;Tested&quot; claims.</li>
          <li><b>Composer</b>: converts the research notes into a strict JSON schema. Every claim must carry an evidence tag and source URL, and anything without one goes into uncertainties.</li>
          <li><b>Human spot-check</b> (curated guides only): high-stakes claims are re-checked against the source pages. Corrections are recorded below.</li>
        </ol>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Verification log</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          {[
            ["Claims checked", checks.length],
            ["Confirmed", count("confirmed")],
            ["Corrected", count("corrected")],
            ["Couldn't verify", count("unverifiable")],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-line bg-panel p-3">
              <div className="text-2xl font-semibold">{v}</div>
              <div className="text-xs text-muted">{k}</div>
            </div>
          ))}
        </div>
        <p className="text-sm">
          The &quot;initial belief&quot; column is what a well-informed first draft (our own, before reading sources) said. We
          corrected {count("corrected")} of {checks.length} checked claims, which is why unchecked generated guides are labeled as
          such. Patterns in the errors: <b>stale facts</b> (GitHub tokens now expire by default; Slack&apos;s 2025 rate-limit change),{" "}
          <b>review gates overstated</b> (Slack, Notion, and Microsoft don&apos;t require app review to distribute), and{" "}
          <b>made-up specifics</b> (exact timelines and costs that providers don&apos;t publish). We also ran {probes} live probes across
          the curated guides.
        </p>
        <div className="overflow-x-auto rounded-xl border border-line bg-panel">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-muted border-b border-line">
              <tr><th className="p-3">App</th><th className="p-3">Claim</th><th className="p-3">Initial belief</th><th className="p-3">Finding</th><th className="p-3">Result</th></tr>
            </thead>
            <tbody>
              {checks.map((c) => (
                <tr key={c.app + c.claim} className="border-b border-line last:border-0 align-top">
                  <td className="p-3 whitespace-nowrap"><Link className="text-accent" href={`/guides/${c.slug}#evidence`}>{c.app.split(" (")[0]}</Link></td>
                  <td className="p-3">{c.claim}</td>
                  <td className="p-3 text-muted">{c.before}</td>
                  <td className="p-3">{c.finding}</td>
                  <td className={`p-3 ${c.status === "confirmed" ? "text-t1" : c.status === "corrected" ? "text-t3" : "text-t4"}`}>{c.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Limitations</h2>
        <ul className="list-disc pl-5 text-sm space-y-1">
          <li>No real provider apps were created and no reviews were submitted. Timelines come from provider statements, not our own approvals.</li>
          <li>Generated guides aren&apos;t human-reviewed, and a generation run can miss pages that block automated fetches.</li>
          <li>Guides go stale. Each shows its date, and generated guides can be regenerated. A production version would re-check sources on a schedule and diff them.</li>
          <li>Real-world wait times (community reports like &quot;approved in 9 days&quot;) aren&apos;t collected yet. They&apos;re the most valuable missing signal.</li>
        </ul>
      </section>
    </div>
  );
}
