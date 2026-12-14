import type { CurriculumDocument, CurriculumManifest } from '../types/quiz';

let manifestCache: CurriculumManifest | null = null;
const docCache = new Map<string, CurriculumDocument>();

export async function fetchManifest(): Promise<CurriculumManifest> {
  if (manifestCache) return manifestCache;
  const res = await fetch(`${import.meta.env.BASE_URL}curricula/manifest.json`);
  if (!res.ok) {
    throw new Error(`無法讀取題綱總表 (${res.status})`);
  }
  manifestCache = (await res.json()) as CurriculumManifest;
  return manifestCache;
}

export async function fetchCurriculumDocument(relativePath: string): Promise<CurriculumDocument> {
  if (docCache.has(relativePath)) {
    return docCache.get(relativePath)!;
  }
  const res = await fetch(`${import.meta.env.BASE_URL}curricula/${relativePath}`);
  if (!res.ok) {
    throw new Error(`無法讀取課綱題庫檔 ${relativePath} (${res.status})`);
  }
  const doc = (await res.json()) as CurriculumDocument;
  docCache.set(relativePath, doc);
  return doc;
}
