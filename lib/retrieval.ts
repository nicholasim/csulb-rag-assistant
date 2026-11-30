/**
 * retrieval.ts: finds the chunks that best match a question (the "R" in RAG).
 *
 * We use BM25, a classic keyword-ranking formula that search engines have used for decades.
 * In plain English, a chunk scores higher when:
 *   1. it contains more of the question's words,
 *   2. those words are rare across the knowledge base ("taco" counts for more than "student"),
 *   3. and it's not just long and full of every word (shorter, focused chunks win ties).
 * No AI and no vector database: just counting words.
 */
import { loadChunks, type Chunk } from "./knowledge";

// Common words that don't help find the right page ("how", "do", "the", ...).
// "csulb" and "campus" are here too, since nearly every page is about CSULB's campus.
export const STOP_WORDS = new Set(
  `a about am an and any are as at be been but by can could did do does for from get got had has have
  he her here how i if in into is it its just me my of on or our please she should so some tell than
  that the their them then there these they this to too us was we were what when where which who whom
  why will with would you your csulb campus`.split(/\s+/),
);

/** Very light "stemming" so plurals match singulars: "tacos" -> "taco", "fees" -> "fee". */
function stem(word: string) {
  if (word.length > 4 && word.endsWith("ies")) return word.slice(0, -3) + "y";
  if (word.length > 4 && /(sses|xes|ches|shes)$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

// Students and web pages often use different words for the same thing.
// When a question uses a word on the left, we also search for the words on the right.
export const SYNONYMS: Record<string, string[]> = {
  much: ["price", "fee"], // "how much is ..." -> pages list "Price" / "Fees"
  cost: ["price", "fee"],
  price: ["fee"],
  tuition: ["fee", "payment"],
  pay: ["payment"],
  deadline: ["last", "day"],
  eat: ["food", "dining"],
  food: ["eat", "dining"],
  grocery: ["food", "pantry"], // "groceries" becomes "grocery" after plural trimming
  pantry: ["food"],
  statu: ["pending"], // "status" becomes "statu" after plural trimming; the To Do List page says "pending", not "status"
  advisor: ["advising"],
  advising: ["advisor"],
  professor: ["instructor", "faculty"],
  orientation: ["soar"],
  textbook: ["d1ta"],
  book: ["textbook"],
  culture: ["cultural"], // Entry 34: "my culture" -> the Student Cultural Resource Centers page
  // Entry 37: name variants for communities, so a student's word reaches pages that spell it
  // differently. Search hints only; never shown as facts, and the BeachSync button keeps the
  // student's own word. (Forms are after tokenize: "trans" becomes "tran".)
  filipino: ["pilipino"],
  pilipino: ["filipino"],
  latino: ["latinx", "latine", "chicanx"],
  latina: ["latinx", "latine", "chicanx"],
  hispanic: ["latinx", "latine", "chicanx"],
  latinx: ["latino"],
  latine: ["latino"],
  chicanx: ["latino"],
  queer: ["lgbtq"],
  gay: ["lgbtq"],
  lesbian: ["lgbtq"],
  tran: ["lgbtq"],
  transgender: ["lgbtq"],
  lgbtq: ["queer"],
  black: ["african"], // matches "Pan-African"
  gaming: ["game", "video"], // Entry 38: "gaming clubs" -> the Video Game Development Association section
  // Entry 46: student abbreviations (search hints only). Each was checked against our pages and kept
  // only if it helps; bio, psych, kin, comm, econ were left out (no pages about those majors, and
  // expanding them pulled up unrelated pages). Two-word and ambiguous ones are in PHRASE_SHORTCUTS.
  cs: ["computer", "science"],
  compsci: ["computer", "science"],
  cec: ["computer", "engineering", "science"], // "CECS" after plural trimming
  finaid: ["financial", "aid"],
  srwc: ["recreation", "wellness"],
  asi: ["associated"],
};

/** Turn text into a list of search words: lowercase, no punctuation, no stop words. */
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/\]\([^)]*\)/g, "]") // ignore link URLs
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !STOP_WORDS.has(w))
    .map(stem);
}

// BM25's two standard tuning knobs (these are the usual textbook defaults).
const K1 = 1.2; // how quickly repeating a word stops adding points
const B = 0.75; // how much to favor shorter chunks

type Index = {
  chunks: Chunk[];
  termCounts: Map<string, number>[]; // for each chunk: word -> how many times it appears
  lengths: number[]; // number of words in each chunk
  avgLength: number;
  docFreq: Map<string, number>; // word -> how many chunks contain it
};

let index: Index | null = null;

/** Build the search index once: count the words in every chunk. */
function getIndex(): Index {
  if (index) return index;
  const chunks = loadChunks();
  const termCounts = chunks.map((chunk) => {
    // The page title, category, and section heading are searched too, so "parking" finds
    // parking pages. The heading is added twice because it says what the chunk is about.
    const counts = new Map<string, number>();
    const searchable = `${chunk.title} ${chunk.category} ${chunk.heading} ${chunk.heading} ${chunk.text}`;
    for (const word of tokenize(searchable)) {
      counts.set(word, (counts.get(word) ?? 0) + 1);
    }
    return counts;
  });
  const lengths = termCounts.map((counts) => [...counts.values()].reduce((a, b) => a + b, 0));
  const docFreq = new Map<string, number>();
  for (const counts of termCounts) {
    for (const word of counts.keys()) docFreq.set(word, (docFreq.get(word) ?? 0) + 1);
  }
  const avgLength = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  index = { chunks, termCounts, lengths, avgLength, docFreq };
  return index;
}

/**
 * Entry 39: in how many sections a word appears (0 if none), after the same tokenizing and
 * stemming the search uses. A word found in only a few sections ("latinx", "fo4") is a specific
 * detail; the citation filter uses it to keep a page that really supports part of a sentence.
 */
export function wordFrequency(word: string) {
  const [token] = tokenize(word);
  return token ? (getIndex().docFreq.get(token) ?? 0) : 0;
}

/** The words of a text that appear in at most `maxSections` sections (but at least one). */
export function rareWords(text: string, maxSections = 5) {
  const { docFreq } = getIndex();
  return [...new Set(tokenize(text))].filter((w) => {
    const n = docFreq.get(w) ?? 0;
    return n > 0 && n <= maxSections;
  });
}

const flat = (s: string) => ` ${s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9']+/g, " ").trim()} `;
let flatTexts: string[] | null = null;
/** In how many sections an exact phrase appears (case and punctuation ignored). */
export function phraseFrequency(phrase: string) {
  if (!flatTexts) flatTexts = getIndex().chunks.map((c) => flat(`${c.title} ${c.text}`));
  const p = flat(phrase);
  return flatTexts.filter((t) => t.includes(p)).length;
}
/** Does this text contain the phrase (case and punctuation ignored)? */
export function textHasPhrase(text: string, phrase: string) {
  return flat(text).includes(flat(phrase));
}

/** Does a chunk contain this (already tokenized) word? */
export function chunkHasWord(chunkId: string, token: string) {
  const { chunks, termCounts } = getIndex();
  const i = chunks.findIndex((c) => c.id === chunkId);
  return i >= 0 && (termCounts[i].get(token) ?? 0) > 0;
}

export type SearchResult = { chunk: Chunk; score: number };

/**
 * Phrase shortcuts for questions whose words don't appear on the page that answers them. Unlike
 * SYNONYMS (one word at a time), these look at the whole question. They only add search words.
 * "did my FAFSA go through" means "is my aid application still pending?", which the MyCSULB
 * To Do List section answers, but that section never says "FAFSA" or "go through" (Entry 28).
 * This works even when the rewrite step times out.
 */
const PHRASE_SHORTCUTS: { when: RegExp[]; add: string }[] = [
  {
    when: [/\b(fafsa|cadaa|dream act|financial aid|aid application)\b/i, /\b(go(ne)? through|went through|status|receiv\w*|process\w*|submitted|pending|approved)\b/i],
    add: "pending to do list",
  },
  // Entry 46: two-word abbreviations, and short ones that are also normal English ("me"). "EE"/"ME"
  // expand only in capitals, or right before a major/class/club word ("me major"), so "help me"
  // never becomes mechanical engineering.
  { when: [/\bcomp\.?\s+sci\b/i], add: "computer science" },
  { when: [/\bpoli\.?\s+sci\b/i], add: "political science" },
  { when: [/\brec\s+cent(er|re)\b/i], add: "recreation wellness center" },
  { when: [/\bEE\b|\bee\s+(majors?|class(es)?|clubs?|students?|department|program|requirements?|advising|degree|courses?)\b/], add: "electrical engineering" },
  { when: [/\bME\b|\bme\s+(majors?|class(es)?|clubs?|students?|department|program|requirements?|advising|degree|courses?)\b/], add: "mechanical engineering" },
];

/** The question plus any shortcut search words that apply to it. */
export function expandQuery(question: string) {
  const extra = PHRASE_SHORTCUTS.filter((s) => s.when.every((re) => re.test(question))).map((s) => s.add);
  return extra.length ? `${question} ${extra.join(" ")}` : question;
}

/** Score every chunk against the question and return the best `limit` matches. */
export function search(question: string, limit = 5): SearchResult[] {
  const { chunks, termCounts, lengths, avgLength, docFreq } = getIndex();
  const words = tokenize(expandQuery(question));
  const queryWords = [...new Set([...words, ...words.flatMap((w) => SYNONYMS[w] ?? [])])];
  const N = chunks.length;

  const results = chunks.map((chunk, i) => {
    let score = 0;
    for (const word of queryWords) {
      const tf = termCounts[i].get(word) ?? 0; // times the word appears in this chunk
      if (tf === 0) continue;
      const df = docFreq.get(word) ?? 0; // number of chunks with this word
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5)); // rare words are worth more
      score += idf * ((tf * (K1 + 1)) / (tf + K1 * (1 - B + (B * lengths[i]) / avgLength)));
    }
    return { chunk, score };
  });

  return results
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
