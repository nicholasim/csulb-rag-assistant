/**
 * check-topics.ts: offline check of the topic pages' data (Entry 47). No API calls.
 *
 *   npm run check:topics
 *
 * Every knowledge file belongs to exactly one subtopic; every page and office exists; slugs are
 * unique; each subtopic has 4 common questions and 2 "you can also ask"; no question repeats.
 */
import { readdirSync } from "node:fs";
import { TOPICS } from "../lib/topics";
import { officialPage, officeNamed } from "../lib/topic-pages";

let failures = 0;
const check = (label: string, ok: boolean, detail = "") => {
  if (!ok) failures++;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${detail ? `: ${detail}` : ""}`);
};

const files = readdirSync("knowledge").filter((f) => f.endsWith(".md")).map((f) => f.slice(0, -3));
const placed = new Map<string, string[]>();
const questions = new Map<string, string[]>();
const slugs = new Set<string>();
let subtopics = 0;
for (const c of TOPICS) {
  check(`category slug "${c.slug}" is unique`, !slugs.has(c.slug));
  slugs.add(c.slug);
  const subSlugs = new Set<string>();
  for (const s of c.subtopics) {
    subtopics++;
    if (subSlugs.has(s.slug)) check(`subtopic slug "${c.slug}/${s.slug}" is unique`, false);
    subSlugs.add(s.slug);
    for (const p of s.pages) placed.set(p, [...(placed.get(p) ?? []), `${c.slug}/${s.slug}`]);
    try {
      s.pages.forEach(officialPage);
    } catch (e) {
      check(`${c.slug}/${s.slug}: pages have a title and url`, false, String(e));
    }
    try {
      officeNamed(s.office);
    } catch (e) {
      check(`${c.slug}/${s.slug}: office exists in directory.json`, false, String(e));
    }
    if (s.questions.length !== 4 || s.alsoAsk.length !== 2) check(`${c.slug}/${s.slug}: 4 questions + 2 also-ask`, false, `${s.questions.length} + ${s.alsoAsk.length}`);
    for (const q of [...s.questions, ...s.alsoAsk]) questions.set(q, [...(questions.get(q) ?? []), `${c.slug}/${s.slug}`]);
  }
}
const missing = files.filter((f) => !placed.has(f));
const twice = [...placed].filter(([, where]) => where.length > 1);
const unknown = [...placed.keys()].filter((p) => !files.includes(p));
check(`every knowledge file is in a subtopic (${files.length} files)`, missing.length === 0, missing.join(", "));
check("no knowledge file is in two subtopics", twice.length === 0, twice.map(([p, w]) => `${p}: ${w.join(" + ")}`).join("; "));
check("every listed page exists in knowledge/", unknown.length === 0, unknown.join(", "));
const repeated = [...questions].filter(([, where]) => where.length > 1);
check("no question appears twice", repeated.length === 0, repeated.map(([q]) => q).join("; "));
console.log(`\n${TOPICS.length} categories, ${subtopics} subtopics, ${placed.size} pages, ${questions.size} questions`);
if (failures) {
  console.log(`${failures} check(s) failed`);
  process.exit(1);
}
console.log("OK: every page has exactly one topic home");
