import { Suspense } from "react";
import { AppSearch, type SearchItem } from "@/components/app-search";
import { curated, library } from "@/data/library";
import { listGeneratedSlugs } from "@/lib/store";

function toItems(generated: Set<string>): SearchItem[] {
  const items: SearchItem[] = library.map((i) => {
    const g = curated[i.slug];
    return {
      name: i.name,
      category: i.category,
      slug: i.slug,
      status: g ? "curated" : generated.has(i.slug) ? "generated" : "none",
      tier: g?.summary.tier,
      effort: g?.summary.activeEffort,
      wait: g?.summary.approvalWait,
    };
  });
  // Guides generated for apps outside the 100-app list
  for (const slug of generated) {
    if (!items.some((i) => i.slug === slug)) {
      items.push({ name: slug.replace(/-/g, " "), category: "Other", slug, status: "generated" });
    }
  }
  return items;
}

async function SearchWithGenerated() {
  return <AppSearch items={toItems(new Set(await listGeneratedSlugs()))} />;
}

export default function Home() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16 space-y-8">
      <section className="space-y-3 text-center">
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">Will your OAuth app take an hour, or a quarter?</h1>
        <p className="text-muted max-w-xl mx-auto">
          Find any app to see how hard its OAuth setup is, how long approval takes, and what an agent can do for you.
        </p>
      </section>
      <Suspense fallback={<AppSearch items={toItems(new Set())} />}>
        <SearchWithGenerated />
      </Suspense>
    </div>
  );
}
