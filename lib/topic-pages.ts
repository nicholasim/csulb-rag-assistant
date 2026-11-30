/**
 * topic-pages.ts: the facts shown on topic pages (Entry 47), read at build time from our approved
 * sources only: each knowledge file's title and official URL (its header), its last-checked date
 * (lib/data/page-checks.json), and the "Who can help" office (lib/data/directory.json, descriptions
 * verified word for word). No Gemini calls and no written summaries. Server only (reads files).
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import pageChecks from "./data/page-checks.json";
import { OFFICES, type Office } from "./directory";
import { findCategory, findSubtopic } from "./topics";

export type OfficialPage = { slug: string; title: string; url: string; checked: string | null };

/** A knowledge file's title and official URL, straight from its header. */
export function officialPage(slug: string): OfficialPage {
  const text = readFileSync(path.join(process.cwd(), "knowledge", `${slug}.md`), "utf8");
  const title = text.match(/^title: "(.*)"$/m)?.[1];
  const url = text.match(/^url: (.*)$/m)?.[1];
  if (!title || !url) throw new Error(`knowledge/${slug}.md has no title or url header`);
  return { slug, title, url, checked: (pageChecks as Record<string, string>)[slug] ?? null };
}

export function officeNamed(name: string | null): Office | null {
  if (!name) return null;
  const office = OFFICES.find((o) => o.name === name);
  if (!office) throw new Error(`office "${name}" isn't in lib/data/directory.json`);
  return office;
}

/** Everything a subtopic page shows that comes from our sources. */
export function subtopicFacts(categorySlug: string, subtopicSlug: string) {
  const category = findCategory(categorySlug);
  const subtopic = findSubtopic(categorySlug, subtopicSlug);
  if (!category || !subtopic) return null;
  return { category, subtopic, office: officeNamed(subtopic.office), pages: subtopic.pages.map(officialPage) };
}
