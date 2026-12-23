import { promises as fs } from "fs";
import path from "path";
import { connection } from "next/server";
import { curated } from "@/data/library";
import type { Guide } from "./schema";

// Generated guides persist to Vercel Blob when BLOB_READ_WRITE_TOKEN is set,
// otherwise to a local .data/ folder (good enough for local dev and demos).
const LOCAL_DIR = path.join(process.cwd(), ".data", "guides");
const blobEnabled = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

export async function saveGuide(guide: Guide) {
  const body = JSON.stringify(guide, null, 2);
  if (blobEnabled()) {
    const { put } = await import("@vercel/blob");
    await put(`guides/${guide.slug}.json`, body, {
      access: "public",
      contentType: "application/json",
      allowOverwrite: true,
      addRandomSuffix: false,
    });
    return;
  }
  await fs.mkdir(LOCAL_DIR, { recursive: true });
  await fs.writeFile(path.join(LOCAL_DIR, `${guide.slug}.json`), body);
}

export async function getGeneratedGuide(slug: string): Promise<Guide | null> {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  await connection(); // generated guides change at runtime; read per request
  try {
    if (blobEnabled()) {
      const { list } = await import("@vercel/blob");
      const { blobs } = await list({ prefix: `guides/${slug}.json`, limit: 1 });
      if (!blobs[0]) return null;
      const res = await fetch(blobs[0].url, { cache: "no-store" });
      return res.ok ? ((await res.json()) as Guide) : null;
    }
    return JSON.parse(await fs.readFile(path.join(LOCAL_DIR, `${slug}.json`), "utf8")) as Guide;
  } catch {
    return null;
  }
}

export async function getGuide(slug: string): Promise<Guide | null> {
  return curated[slug] ?? (await getGeneratedGuide(slug));
}

export async function listGeneratedSlugs(): Promise<string[]> {
  await connection();
  try {
    if (blobEnabled()) {
      const { list } = await import("@vercel/blob");
      const { blobs } = await list({ prefix: "guides/" });
      return blobs.map((b) => b.pathname.replace(/^guides\/|\.json$/g, ""));
    }
    const files = await fs.readdir(LOCAL_DIR);
    return files.filter((f) => f.endsWith(".json")).map((f) => f.replace(/\.json$/, ""));
  } catch {
    return [];
  }
}
