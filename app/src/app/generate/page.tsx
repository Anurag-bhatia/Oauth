import { Suspense } from "react";
import { Generator } from "@/components/generator";

async function GeneratorFromQuery({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q : "";
  return <Generator initialQuery={query} autoStart={Boolean(query)} />;
}

export default function GeneratePage({ searchParams }: PageProps<"/generate">) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Generate a guide</h1>
      <p className="text-muted text-sm">
        The agent searches official docs, reads the developer portal and review policies, and probes public OAuth endpoints.
        It then writes a guide with every claim tagged by its evidence.
      </p>
      <Suspense fallback={<Generator />}>
        <GeneratorFromQuery searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
