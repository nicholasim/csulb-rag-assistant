# CSULB Services Assistant

A chat assistant for CSULB students. You ask a question about a campus service (parking, financial aid, registration, health, clubs and so on) and it answers using only official CSULB web pages, with a link to every page it used. If our pages don't cover something, it says so instead of guessing, and points you to the office that can help.

**Live app:** https://csulb-rag-assistant.vercel.app/

> Student class project (IS300 capstone). Not an official CSULB service.

## What it does

- **Answers with sources.** Every answer has numbered citations. Click a source chip and you see the exact passage plus a link to the official page.
- **Asks when it's not sure what you mean.** "How do I apply?" could be admission, scholarships, graduation or financial aid, so it asks which one.
- **Admits when it doesn't know.** You get the exact sentence "I do not have enough information in the provided CSULB sources." It usually also shows a **Who can help** card with the right office's name, page, and its phone or email when we've verified them. Off-campus questions get example questions instead. There's also a "Request this topic" button, which logs only the question text.
- **Crisis messages skip everything else.** They get a fixed reply with CAPS crisis contacts from the CAPS page, plus 911 and the 988 Lifeline. No AI is involved.
- **Handles messy typing.** Small typos get fixed for searching, but only toward words on our pages, and real English words are left alone. Common student abbreviations like "cs", "finaid", "srwc" and "rec center" are expanded for search.
- **Club search.** Club questions get answered from the college and department club pages we have, plus a button that opens a matching search on BeachSync (we only link to it, we never download it).
- **Topic pages.** "Browse by service" in the sidebar opens 9 categories with 38 subtopics. Each subtopic page lists the office that can help, every official page we have on it (with the date we last checked it), and questions you can click to start a chat. No AI writes anything on these pages.
- **Recents.** Your chats are saved in your own browser only (at most 30). Nothing goes to a server. You can delete one or clear them all.
- **Collapsible sidebar** on desktop. It folds into a thin icon rail and remembers your choice. Mobile gets a menu drawer instead.
- **Phone numbers** always show as "(562) 985-4101", and tapping one calls it.
- **Copy button** copies the answer as plain text with its sources listed underneath.
- **Progress steps** while you wait, like "Searching 151 CSULB pages…" then "Reading 8 matching sections…".
- **Follow-up suggestions**, a Stop button, editing your last question, and friendly errors with a "Try again" button. Questions are capped at 500 characters.

## How it works

1. **The knowledge base.** We downloaded 151 official CSULB pages (mostly csulb.edu, plus ASI's sites asicsulb.org and asirecreation.org, and CSULB's IT help center on csulb.teamdynamix.com) and saved them word for word as text files in `knowledge/`. They're split into 760 sections. Club and student-group pages get emails, phone numbers and staff contact lines stripped out before saving. A separate list of 42 campus offices lives in `lib/data/directory.json`; it's only used for the Who can help card, never as a source for answers.
2. **Quick checks first.** Crisis words get the crisis reply right away. "hi" and "thanks" get a canned reply. Typos get fixed for searching.
3. **Rewriting the question.** A small Gemini call turns your wording into 1 to 3 clean search queries ("how much $$ to park for the whole yr" becomes something about semester parking permit prices). It strips out IDs, emails and phone numbers first. The built-in preset questions skip this step.
4. **Finding the right sections.** Two searches run side by side. One matches keywords (BM25). The other matches meaning, using embeddings we built ahead of time. The results get merged and the top 8 sections move on. If nothing scores well enough, you get the fallback without any AI call.
5. **Writing the answer.** Gemini gets only those 8 sections and a strict set of rules: use only these sources, cite them, copy contact details exactly, show both dates when sources disagree, no medical, legal or financial advice, and fall back if the sources don't really answer it.
6. **Checking the answer.** Every email, phone number and link in the answer has to appear in the sections Gemini was shown. Anything that doesn't gets removed. Then, when one citation points to several pages, only the pages that actually support that text stay cited.

## Tech stack

- Next.js 16.4.6 (App Router), React 19.3.0, TypeScript, Tailwind CSS 4.3.3, shadcn components
- Gemini API through `@google/genai`: `gemini-3.5-flash-lite` answers by default, `gemini-3.8-flash` steps in when it's busy, and `gemini-embedding-001` handles meaning search
- cheerio and turndown to download pages and turn them into Markdown
- Playwright for the browser checks
- Hosted on Vercel

## Running it locally

You'll need Node and a Gemini API key.

```bash
npm install
```

Make a file called `.env.local` in the project root:

```
GEMINI_API_KEY=your-key-here
```

That file is in `.gitignore`, so it never gets committed. Keep it that way. The key is only read on the server, inside the API route, and it's never logged or sent to the browser. You can also set `GEMINI_MODEL`, `GEMINI_BACKUP_MODEL`, `GEMINI_REWRITE_MODEL` or `GEMINI_EMBEDDING_MODEL` if you want different models.

```bash
npm run dev       # http://localhost:3000
```

For a production build: `npm run build`, then `npm run start`.

### npm scripts

**Running the app:** `dev`, `build`, `start`, `lint`

**Live tests** (these call Gemini, so they cost a little):

- `npm run test:questions` runs a question set against a running app.
  - `TESTS_FILE` picks the set; the default is `tests/test-questions.json`.
  - `RESULTS_FILE` says where the results table goes.
  - `ONLY=3,7` runs just those tests, and `APP_URL` points at the app.
  - Other sets are `tests/student-questions.json`, `tests/preset-questions.json`, `tests/community-questions.json`, `tests/club-and-gaming-questions.json`, `tests/abbreviation-questions.json` and `tests/held-out-questions.json`.
  - For example, the held-out set: `TESTS_FILE=tests/held-out-questions.json RESULTS_FILE=docs/test-results-held-out.md npm run test:questions`
  - Before you trust a result, stop any old server and test a fresh `npm run build` plus `npm run start`. An old server still holding the port once gave us a bad run (prompt log, Entries 50 and 51).
- `npm run test:stop-edit` checks that stop and edit keep the chat history right.

**Offline checks** (no Gemini calls): `check:presets`, `check:coverage`, `check:follow-ups`, `check:timeouts`, `check:stream`, `check:copy`, `check:phone`, `check:test-rules`, `check:topics`

**Browser checks** (Playwright, with fake replies): `check:sidebar`, `check:recents`, `check:topics-ui`. These need the app running.

**Tools:**

- `npm run explain -- "your question"` shows how a question was searched (rewrites, keyword matches, meaning matches) without writing an answer.
- `screenshots` takes the screenshots.
- `english-words` builds the word list for the spelling fixer.

## Refreshing the sources

CSULB edits its pages, so re-download them before a demo:

```bash
npm run fetch-sources                            # all pages
ONLY=caps,parking-permit-information npm run fetch-sources   # just some
```

Then look at `git diff knowledge/` to see what CSULB changed, and rebuild the meaning-search data:

```bash
npm run embeddings
```

It only re-embeds sections whose text changed. Run `npm run check:coverage` and `npm run check:presets` afterward. The fetch script also re-checks the office list and tells you if an office's description no longer matches its page. It never touches BeachSync, whose robots.txt disallows `/engage/api/`.

## Where things stand

| What | Number | Where it's from |
|---|---|---|
| Official pages in the knowledge base | 151 (760 sections) | `knowledge/` |
| Offices for the Who can help card | 42 | `lib/data/directory.json` |
| Topic pages | 9 categories, 38 subtopics | `npm run check:topics` |
| Original test set | 39 of 42 passed (12/3/2026) | `docs/test-results.md` |
| Real-student set (messy wording) | 48 of 48 passed (12/3/2026) | `docs/test-results-students.md` |
| Community questions | 10 of 10 (12/3/2026) | `docs/test-results-community.md` |
| Club and gaming questions | 7 of 7 (12/3/2026) | `docs/test-results-clubs.md` |
| Abbreviation and "best" questions | 10 of 10 (12/3/2026) | `docs/test-results-abbreviations.md` |
| Held-out set (25 new questions, never tested or tuned on) | 22 of 25 (12/3/2026) | `docs/test-results-held-out.md` |
| Preset questions (every clickable question in the app) | 227 of 228 (12/3/2026) | `docs/test-results-presets.md` |
| Expected page reaches the top 8 sent to Gemini | 152 of 157 questions (4 have no approved page) | `npm run check:coverage` |
| Cost | about $0.0035 per question | prompt log, Entry 23 |

The six other 12/3 runs all used one fresh production build of the current code (prompt log, Entry 51), with no network errors. The held-out set ran earlier that day on its own fresh build (Entry 50).

- **Original set (3 misses):** #3, the drop deadline, gave both dates but didn't say to confirm them, a known limitation. #17, taco spots near campus, said our sources don't list any, then named an on-campus taco place instead of giving the fallback. #28 spelled an advisor's name "Garsi" instead of "Garris".
- **Presets (1 miss):** #202, "Can I use financial aid to study abroad?", fell back, because our pages don't actually say.

The cost figure comes from a full live run of about 135 questions that cost about $0.48.

## Known limitations

These come from `docs/requirements-checklist.md` and the prompt log (Entries 50 and 51 for the newest ones).

- **Conflicting dates.** The enrollment page lists two different dates for the Spring 2027 drop deadline (Feb. 3 and Feb. 2). The prompt says to show both, but Gemini doesn't always do it.
- **Scores can't tell an unsupported question from an answerable one.** Keyword and meaning scores overlap, so the no-AI cutoff only catches near-empty matches. Gemini's grounding rules do most of the work there.
- **The crisis check is keyword matching.** Indirect wording can slip past it. Those messages still go through the normal flow. It also catches false alarms like "financial crisis", which is the safe direction.
- **Pages go stale.** Some pages still show dates that have passed, like the cultural graduation celebration pages. The assistant repeats dates the way the page states them.
- **Some things just aren't in our sources.** Library building hours live on a separate booking site. The course catalog blocks scripted downloads, so only Engineering majors (including CS) have major-specific requirements. The Writing Center page doesn't say where the center is.
- **Clubs.** Our pages only list some clubs. BeachSync listings are written by student organizations, and we only link to its search page.
- **Who can help isn't always specific.** When no office matches well, it shows Dean of Students instead of guessing.
- **Gemini can be busy.** A 503 shows "Gemini is busy, try again", even on the paid tier. Every question finishes within about 28 seconds, either with an answer or a friendly error.
- **Follow-up suggestions** match a page Gemini was shown, but that page doesn't always state the specific fact.
- **Names in answers can be misspelled.** Gemini wrote "Angela Garsi" when the page says "Angela Garris" (original test #28, Entry 51). The contact check covers emails, phone numbers and links, but not names.
- **Near-campus questions can get on-campus info instead of the fallback.** "Taco spots near campus" got an on-campus taco place (original test #17, Entry 51).
- **Very short ambiguous questions sometimes get guessed.** "how do i get a refund" and "where do i sign up" got the most common meaning instead of a clarifying question (held-out #16 and #14, Entry 50). It changes from run to run: #14 passed once and failed the next time.
- **Names** in a question can still reach the search queries. IDs, SSNs, emails and phone numbers get stripped by code, but names depend on the rewrite prompt.
- **ALL CAPS words are never spell-corrected**, so "PARKNG PERMIT" won't get fixed.
- **Recents is per browser.** On a shared or lab computer, the next person could see the list.
- **Trademark.** The shark mascots and "LB" are Long Beach State's athletics marks, used for a class project. The site asks search engines not to list it. Confirm with the instructor before any public sharing.

## About the project

### The problem

CSULB's service information is spread across dozens of department websites. Each one is organized its own way, and the navigation is indirect, so it's easy to get lost. Students end up confused and frustrated. Some give up and ask a friend, and word of mouth isn't always right.

### Who it affects and why it matters

Pretty much every student runs into this at some point. New students are trying to find orientation and get settled. Commuters need parking and shuttle info. International students are figuring out a whole new system, like how to get a Social Security number so they can work on campus.

A lot of these questions come with a deadline: the add/drop date, paying tuition before you get dropped from your classes, your enrollment window. Get one wrong and it can cost you a class.

### How students find information today, and what's wrong with it

Right now you have to figure out which office handles your question, find their site, and dig through it. If the answer touches two offices, you do that twice.

Even the official pages don't always agree with themselves. The enrollment page lists two different dates for the Spring 2027 drop deadline, Feb. 3 in one table and Feb. 2 in another. Some pages still show dates that have already passed. So even a student who finds the right page can walk away with the wrong answer.

### How we measure success

We hold the assistant to a few things. Answers have to match the official pages. It has to cover all ten core service areas. Every unsupported question should get the fallback instead of a guess, and when a question is unclear it should ask what you mean. Answers should be easy to read.

All of that gets checked with live test sets, each with expected facts that the test script looks for. The other goal is saving students time: one place to ask instead of a hunt across department sites. We haven't measured that directly.

### Our solution

The assistant searches 151 official CSULB pages first. Then Gemini writes an answer using only the sections it found, and every claim gets a citation you can click. If the pages don't answer the question, you get an honest "I do not have enough information in the provided CSULB sources." and the office that can help.

Code checks the answer before you see it. Every email, phone number and link has to appear in the sources. And when one citation points to several pages, only the pages that actually support that text stay cited.

### Users and main features

It's built for students. You open the app, see a few example questions, and type yours however you'd normally say it. Typos and abbreviations are fine. You get an answer with source chips, a couple of follow-up questions you could ask next, and a copy button.

If you'd rather browse, "Browse by service" in the sidebar opens topic pages that list every official page we have on each subject. Your chats show up under Recents, saved only in your browser. The full list is in [What it does](#what-it-does).

### Where the information comes from and how the assistant uses it

Everything comes from official CSULB pages: mostly csulb.edu, plus ASI's sites (asicsulb.org, asirecreation.org) and CSULB's IT help center (csulb.teamdynamix.com). They started with the approved sources table in our design brief, plus pages the team approved later to fill gaps. There are 151 of them, copied word for word, and each one shows the date we last checked it.

Club and student-group pages have emails, phone numbers and staff contact lines stripped out before they're saved. Office pages keep the office's own phone and email, but never staff names. BeachSync, where most club listings live, is only linked, never downloaded.

There's also a list of 42 campus offices. It's only used to pick the Who can help card, never as a source for answers. For each question, the top 8 matching sections are the only thing Gemini gets to see.

### How we tested it, and the tradeoffs we made

We keep seven live test sets and record every run in `docs/test-results*.md`. The latest runs:

- the original set: 39 of 42;
- the real-student set, with messy wording: 48 of 48;
- community questions 10 of 10, club and gaming questions 7 of 7, abbreviation questions 10 of 10;
- the preset questions: 227 of 228;
- the held-out set, 25 questions the assistant was never tested or tuned on: 22 of 25.

The misses are listed under [Where things stand](#where-things-stand). One is worth calling out: in the original set, the assistant spelled an advisor's name "Garsi" when the page says "Garris". Our code double-checks emails, phone numbers and links, but not names.

There are offline checks too. In 152 of 157 coverage questions, the expected page makes it into the top 8 sections Gemini sees. Others cover citations, phone formatting, timeouts and the UI.

We made some tradeoffs along the way. Answers come from a cheaper model, `gemini-3.5-flash-lite`, and `gemini-3.8-flash` steps in when it's busy. The grounding rules are strict on purpose, so the assistant says "I don't know" more often than a looser one would, but it doesn't make things up. Clubs got the short end: since we can't download BeachSync's data, most club questions end with a link to its search page.

### Expected value

Students get one place to ask, and every answer links back to the official page so they can double-check it. In the latest runs, unsupported questions fell back 6 of 6 times in the real-student set and 2 of 3 in the original set. The third, taco spots near campus, didn't make anything up. It said our sources don't list taco spots near campus, then mentioned an on-campus taco place instead of giving the fallback.

It's cheap to run, too: about $0.0035 per question, so $5 covers about 1,400 student questions.

### Limitations and what a real launch would need

The everyday limits are listed under [Known limitations](#known-limitations). A real launch would need more than this class project has.

- Real chat history across devices would need student accounts and server storage with a retention and privacy policy. Recents is deliberately browser-only.
- A full club directory would need an official data feed from Student Life & Development. BeachSync (csulb.campuslabs.com, run by Campus Labs) doesn't allow automated access to its data (its robots.txt disallows `/engage/api/`). For now the assistant only links to BeachSync's search page.
- The pages need re-fetching on a regular schedule, since CSULB edits them. Our last refresh changed 4 pages, including the transfer admission dates.
- The shark mascots and "LB" are Long Beach State's athletics marks. We'd need permission to use them, or we'd have to replace them.

### Recommendation and next steps

We'd start with a small pilot alongside the offices that get these questions most, like Enrollment Services, Financial Aid, Parking, Student Health and CAPS. They're also the people best placed to tell us when an answer is off.

Before that, CSULB should officially approve the source list. Right now it's the list our team approved: the brief's sources table, plus pages we signed off on before downloading them.

Keeping the pages current matters most. Today someone runs `npm run fetch-sources` by hand and reads `git diff knowledge/` to see what changed. That should become an automatic weekly refresh, with a person reviewing the changes before they go live. Our 11/29 refresh alone changed 4 pages.

We'd also want a proper accessibility review. So far we've only checked it ourselves: keyboard navigation, screen-reader labels, color contrast and reduced motion.

Student accounts should only be added if CSULB wants chat history across devices. Until then, Recents stays in the browser and no chat history lives on a server. If clubs matter, the next step is the official data feed from Student Life & Development.
