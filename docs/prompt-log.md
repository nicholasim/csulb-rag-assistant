# Prompt Log: CSULB Services RAG Assistant

The assignment needs at least 5 meaningful prompt iterations and at least 2 times the AI got something wrong and we fixed or redirected it. Add an entry every time you give Claude Code a real prompt, not just "yes" or "continue".

---

## Entry 1 (Phase 1: Knowledge base)

**Date:** 2026-11-11
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt:**
> Read everything in docs/ first: the assignment (is300_capstone.docx), our Solution Design Brief (PDF), and prompt-log.md. We're building the CSULB Services RAG Assistant described there. The brief is our spec, so follow it.
>
> STACK (already set up): Next.js 16 App Router, TypeScript, Tailwind, shadcn/ui. Gemini via the official @google/genai SDK (not the OpenAI-compatible endpoint, since our "AQ." key fails there). Key in .env.local as GEMINI_API_KEY, server-only, never hardcoded/logged/sent to the browser. Optional GEMINI_MODEL env variable. Deploying to Vercel, so no separate server or paid database.
>
> HOW IT SHOULD WORK: (1) Knowledge base: one Markdown file per approved source in knowledge/ with a header (title, url, category, date retrieved), URLs from the "CSULB Sources" table. (2) Retrieval: chunk by heading (~150-300 words), find top 3-5 chunks with simple keyword ranking like BM25, no vector database. (3) Fallback: if nothing matches well, skip the LLM and reply exactly "I do not have enough information in the provided CSULB sources." plus the most related department page. (4) Answer: send chunks + question to Gemini with a strict system prompt (sources only, inline [1] citations, clarifying question when ambiguous, exact fallback sentence, no medical/legal/financial advice, no personal info). (5) API returns the answer plus sources used (title, url, excerpt).
>
> UI, ERROR CASES, and TESTING requirements (welcome message with example questions, category sidebar, source chips, black and gold, friendly errors for empty / over 500 characters / missing key / Gemini errors, tests/test-questions.json with 12+ questions and an npm results-table script).
>
> WORK IN PHASES. Stop after each one so I can review, commit, and log it.
> Phase 1: Build the knowledge base only. Fetch each URL and copy the page's actual text into Markdown. Do NOT summarize or reword, because exact dates, prices, and contacts matter. If a page fails to load or looks incomplete, tell me instead of filling gaps. Also flag: (a) the "campus map and parking" link is a conference page, not an official map page, so suggest an official CSULB replacement; (b) Bookstore/Day 1 Textbooks, Orientation, and Instructor Information have no sources, so ask whether to add sources or treat them as intentionally unanswerable.

**What the AI did:**
- Read the assignment PDF (it is `is300 capstone.pdf`, not a .docx) and the Solution Design Brief.
- Wrote `scripts/fetch-sources.ts` (run with `npm run fetch-sources`). It downloads all 14 approved CSULB pages, keeps only the main page content plus the page's sidebar, and converts the HTML to Markdown with a converter (no AI rewording). Each file in `knowledge/` gets a header with title, url, category, and date retrieved.
- Read every generated file to check it against the real page, then reported problems instead of filling gaps:
  - **Academic Advising is incomplete.** The page loads advising centers in batches behind a "Load More" button. Only the first batch (10 centers, ending at English) was captured. Four more batches (35 centers, including Business, Engineering, Natural Sciences, and Arts) live at `?page=1` to `?page=4`.
  - **Thin pages.** Library Services and Student Health are mostly lists of links (nothing on reserving a study room, no clinic hours or phone). International advising names no specific advisors.
  - **Source quirks copied exactly.** The enrollment page lists two different Spring 2027 drop deadlines (Feb. 3 and Feb. 2). The parking page announces a fee freeze but shows the motorcycle permit rising from $129 to $140. The food page lists "Playa Tacos and Mas" on campus, which affects our "taco spots near campus" unanswerable test.
- Flag (a): recommended replacing the 2024 conference map page with the official Permit Information page (as a knowledge source) and https://www.csulb.edu/maps (as the page to send students to).
- Flag (b): found official pages for Day 1 Textbook Access and SOAR orientation. Recommended treating instructor ratings as intentionally unanswerable, since no official CSULB source exists.

**Did it work?** Partly. All 14 pages downloaded, but Academic Advising is incomplete and some pages are thin. Three decisions are waiting on us (advising batches, map replacement, new sources).

**Troubleshooting or redirection (if any):**
The first version of the script produced bad output that Claude caught by reading each file:
- **Broken tables.** Table cells with line breaks, paragraphs, or numbered lists split rows apart on the enrollment page (Reinstatement, Permission to Add) and the parking fee table ("Short-Term / 30 min"). Fixed by flattening multi-line cells into one line.
- **Footnotes merged into words.** "Motorcycle Semester¹" became "Motorcycle Semester1". Fixed by writing footnotes as "^1".
- **Missing contact info.** The Technology Help Desk phone, email, and hours were missing because they are in the page sidebar, not the main content. Fixed by including the sidebar.
- **Smaller fixes.** Leftover image links were removed, empty "Sidebar" headings were removed, and the retrieved date was changed from UTC (which showed tomorrow) to local time.

**Screenshot / commit:**

---

## Entry 2 (Phase 1: Filling knowledge base gaps)

**Date:** 2026-11-11
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt:**
> Answers:
> 1. Yes, fetch all four remaining Academic Advising batches (?page=1 to ?page=4) and merge them into academic-advising.md. "Find my advisor's contact info" is a Must story in our brief.
> 2. Yes, replace the conference map page with the Permit Information page as a knowledge source. Use csulb.edu/maps as the link we point students to for map questions.
> 3. Yes, add the Day 1 Textbook Access and SOAR pages. Treat instructor ratings as intentionally unanswerable. That'll be one of our fallback test cases.
>
> Two more gaps to fill:
> 4. International advising: also fetch the Staff Contacts page that the meet-an-advisor page links to, so "who is my international advisor" can actually be answered.
> 5. Find an official csulb.edu library page about reserving group study rooms and add it. If none exists, tell me, and we'll treat that question as unanswerable.
>
> For the conflicting Spring 2027 drop dates (Feb 2 vs Feb 3): keep both as-is. In Phase 2, the system prompt should tell Gemini that when sources conflict, it shows both and tells the student to confirm with the office.
>
> Re-run the fetch script, re-check the new and changed files, update the prompt log, then stop. Don't start Phase 2 yet.

**What the AI did:**
- **Academic Advising:** taught the fetch script to handle "Load More" pages. It downloads the 4 extra batches, copies only the advising-center entries (each batch repeats the page intro), and merges them into `academic-advising.md`. The file now lists all 45 advising centers instead of 10, including Business (Center for Student Success), Engineering, Natural Sciences, and the Arts.
- **Campus map:** removed the 2024 conference page and added the official Permit Information & Regulations page (`parking-permit-information.md`). It covers where and how to buy permits, which lots each permit is valid in, refunds, and overnight parking. `csulb.edu/maps` is saved as a to-do for Phase 2, as the department link for map questions.
- **New sources:** added Day 1 Textbook Access (category "Bookstore"), SOAR orientation (category "Orientation"), and the International Staff Contacts page. That page names the three International Student Advisors with email and phone.
- **Library study rooms:** searched the library's own pages and the web. No official csulb.edu page explains how to reserve a group study room. The closest is the library "Study Areas" page, which lists the floors where group study is allowed but says nothing about reserving. Not added; the question will be treated as unanswerable.
- Re-ran the script (17 sources, all loaded), type-checked it, and read every new or changed file.
- The knowledge base now has 17 files.

**Did it work?** Yes. All 17 pages downloaded and the new files are complete.

**Troubleshooting or redirection (if any):**
- **Redirection from us:** we told Claude to fetch the rest of the Academic Advising page, swap the conference map page for an official one, add the Staff Contacts page, and look for a study room page. Claude had only flagged these in Entry 1.
- **Wrong number from Claude:** in Entry 1, Claude said the first Advising batch had 15 centers. Counting after the merge showed it was 10 (10 + 10 + 10 + 10 + 5 = 45). Entry 1 was corrected.
- **Bug found and fixed:** after the first merge, a leftover "Load More" button label was still in the file. Fixed by removing that button too.

**Notes for Phase 2:**
- System prompt: when sources conflict (e.g., Spring 2027 drop deadline Feb. 2 vs Feb. 3), show both and tell the student to confirm with the office.
- Fallback links: send map questions to https://www.csulb.edu/maps.
- Expected unanswerable questions: instructor ratings, reserving a group study room, "taco spots near campus".
- The Day 1 page's sidebar still lists Spring 2026 deadlines (already past). Copied as-is, but keep it in mind when testing.
- Most advising entries link to a "Contact & Location" page instead of listing phone numbers. The assistant can name the right center and link it, but usually not give a phone number.

**Screenshot / commit:**

---

## Entry 3 (Phase 2: Retrieval, fallback, and the Gemini API route)

**Date:** 2026-11-11
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt:**
> Start Phase 2: retrieval, fallback logic, and the Gemini API route. Follow the original plan, plus:
>
> - When sources conflict (like the Feb 2 vs Feb 3 Spring drop date), show both and tell the student to confirm with the office.
> - For map or "how do I get around campus" questions, point students to https://www.csulb.edu/maps.
> - Advising entries usually link to a "Contact & Location" page instead of a phone number. In that case, name the right advising center and give the link. Never make up a phone number or email.
> - Fallback answers should suggest the most related department page when one exists in the knowledge base.
> - Before calling Gemini, check that GEMINI_API_KEY exists, and return a friendly error if it doesn't.
>
> Test it from the terminal (not the UI yet) with at least these, and show me the actual output for each:
> 1. "How much is a semester student parking permit?" (should answer with source)
> 2. "Who are the international student advisors?" (should answer with names)
> 3. "How do I apply?" (should ask a clarifying question)
> 4. "Where are the nearest taco spots near campus?" (should fall back, even though Playa Tacos is on campus)
> 5. "Who is the best professor for CECS 326?" (should fall back)
> 6. "How do I reserve a group study room?" (should fall back)
>
> If any of those don't behave as expected, tell me what happened before you fix it. Then update the prompt log and stop before Phase 3.

**What the AI did:**
Built the back end of the RAG flow (question -> retrieve -> AI answer -> answer + source):
- `lib/knowledge.ts`: loads the 17 knowledge files and cuts them into 92 chunks of about 150-300 words, split at headings. Big tables are split between rows, repeating the header row in each piece.
- `lib/retrieval.ts`: BM25 keyword search that finds the top 5 chunks for a question. It drops filler words ("how", "the", "csulb"), treats plurals like singulars ("tacos" = "taco"), and has a short synonym list ("how much" also searches "price" and "fee").
- `lib/gemini.ts`: the strict system prompt and the Gemini call (official `@google/genai` SDK, Interactions API). Gemini must reply in a fixed JSON format labeled `answer`, `clarify`, or `fallback`, so the code knows which kind of reply it got. Model: `gemini-3.8-flash`, changeable with `GEMINI_MODEL`. `store: false` keeps students' questions from being saved on Google's servers.
- `lib/rag.ts`: the full pipeline:
  - check the input (empty, over 500 characters);
  - retrieve the top chunks;
  - if the best match scores under 3.0 (only one common word matched), reply with the exact fallback sentence without calling the AI;
  - otherwise ask Gemini with only those chunks;
  - double-check every email, phone number, and link against the sources;
  - return the answer plus the cited sources (title, url, short excerpt).
- `app/api/chat/route.ts`: the `POST /api/chat` endpoint. Every problem becomes a friendly JSON error, never a crash or stack trace.
- `next.config.ts`: tells Vercel to include the `knowledge/` files when deploying.

Final test results (from the terminal, against the running app):
| # | Question | Expected | Result |
|---|---|---|---|
| 1 | How much is a semester student parking permit? | answer + source | "$259 [1, 5]" with chips for the Fee Schedule and Permit Information pages. PASS |
| 2 | Who are the international student advisors? | names | Ignacio Castor, Tammy Guzman, Angela Garris with emails, phone 562-985-2919 [2]. PASS |
| 3 | How do I apply? | clarifying question | "Do you mean admission, scholarships, graduation, financial aid, or something else?" PASS |
| 4 | Where are the nearest taco spots near campus? | fallback | Exact fallback sentence + link to the Eat and Shop page. PASS |
| 5 | Who is the best professor for CECS 326? | fallback | Exact fallback sentence (no related department). PASS |
| 6 | How do I reserve a group study room? | fallback | Exact fallback sentence + link to University Library Services. PASS |

Also checked:
- Advising question: named the Computer Science advising center and gave its Contact & Location link, no made-up number.
- Map question: pointed to csulb.edu/maps.
- Error cases: empty question, 639-character question, malformed request, and missing API key all return friendly messages.

**Did it work?** Partly. All 6 required questions pass, but only after fixing several problems (below), and the conflicting-dates rule only works some of the time.

**Troubleshooting or redirection (if any):**
1. **Gemini was overloaded, so the first test run failed completely.** Questions 1-3 returned friendly errors after about 9-37 seconds each. Claude checked the server log and made a direct test call. The cause was Google's servers: `503 gemini-3.8-flash is currently experiencing high demand`. Our API key was fine. The SDK's automatic retries made students wait about 34 seconds, and one retry also hit a Node.js bug that showed up as a confusing "connection error".
   **Fix:** if the main model is overloaded (503), rate-limited (429), erroring, or times out, the app switches right away to a backup model (`gemini-3.5-flash-lite`, changeable with `GEMINI_BACKUP_MODEL`). No long retries. Answers now take 1-4 seconds.
2. **The AI made up an email address.** On the backup model, question 2 showed `angela.garris@csulb.edu`, but the link behind it was `mailto:angela.gizzis@csulb.edu`, an address that doesn't exist.
   **Fix:** added a safety check in `lib/rag.ts`. Every email, phone number, and link in an answer must appear word for word in the retrieved sources. Anything that doesn't is removed, and the student sees a note to check the source page. Tested on the exact bad answer: the wrong address was removed and the correct one kept.
3. **Question 5 hit the free-tier rate limit (429)** after many test calls. The student-facing message worked ("too many questions right now, please wait a minute"), but the test never ran. The backup-model fix above now also covers 429.
4. **Retrieval missed the price table.** For "How much is a semester student parking permit?", the chunks with the actual prices weren't in the top 10. Pages that repeat "parking" and "permit" outranked them, and "how much" didn't match "Price". Fixed by adding synonyms and counting section headings twice. The price tables now rank #1 and #5.
5. **Source excerpts showed the wrong line.** The parking chip quoted a sentence about sponsored students instead of the $259 row. Later, citation markers like "[1, 5]" were counted as matching numbers. Date excerpts were also cut off before the date. Fixed by picking the source line that shares the most facts (especially numbers) with the sentence citing it, and by shortening long table descriptions so the dates still show.
6. **Conflicting dates (not fully fixed).** "What is the last day to drop a class without a W in Spring 2027?" answered only Feb. 3. Retrieval had found the Feb. 2 chunk (ranked #2); the backup model just didn't connect the two dates. Added a more explicit rule with an example to the system prompt. "When is the add/drop deadline for spring?" now shows both dates and says to confirm with Enrollment Services, but the "without a W" wording still gets only Feb. 3. Retest when `gemini-3.8-flash` is available again.

**Notes for later phases:**
- Optional settings for `.env.local` and Vercel: `GEMINI_MODEL` (main model, default `gemini-3.8-flash`) and `GEMINI_BACKUP_MODEL` (default `gemini-3.5-flash-lite`). `gemini-4-carbon` isn't usable on our free tier (its limit is 0).
- The API accepts an optional `history` (the last few chat messages), so a follow-up like "graduation" after "How do I apply?" can be understood. The Phase 3 UI should send it.
- Phase 4: add the conflicting-date questions to the test file, and spread the tests out in time to avoid free-tier rate limits.

**Screenshot / commit:**

---

## Entry 4 (Requirements checklist and team decisions)

**Date:** 2026-11-11
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt:**
> Create docs/requirements-checklist.md from the assignment PDF and our design brief. List every requirement as a checkbox, grouped like this: Prototype, Prompt log, Design brief features, Accuracy, Presentation. Mark what's already done with a note on where (file or commit). From now on, update this checklist at the end of every phase, along with the prompt log.
>
> (Follow-up) Decisions on the four checklist items:
> 1. Add the official CSULB Basic Needs page as a source (category: Basic Student Support). Re-run fetch-sources and check the new file.
> 2. Build a simple version of "write a claim": on fallback answers, show a "Request this topic" button. When clicked, log the question text only (no IP or personal info) on the server with console.log so it shows up in Vercel logs, and tell the student "Thanks, we'll consider adding this topic." No database. Build the button as part of Phase 3.
> 3. "Student experiences and reviews": don't build it. Mark it as future work in the checklist, because it conflicts with our official-sources-only rule.
> 4. Source quirks: keep them as-is and mark them in the checklist for our testing/limitations slide.

**What the AI did:**
- Created `docs/requirements-checklist.md`. Every requirement from the assignment and the design brief is a checkbox, and done items point to a file or commit.
- While building it, Claude scanned every commit for the API key. None found: `.env.local` has never been committed.
- Claude flagged four brief items that needed a team decision:
  - Basic Student Support had no source.
  - "Write a claim" wasn't planned.
  - "Student reviews" conflicts with using official sources only.
  - Some source quirks needed a decision.
- After our decisions, added the official Basic Needs page (https://www.csulb.edu/student-affairs/basic-needs) to `scripts/fetch-sources.ts` and re-ran it. The new `knowledge/basic-needs.md` (351 words) has the office location, email, phone, hours, eligibility questions, and resource links. Questions about food or housing help now retrieve it.
- The re-run also showed that none of the other 17 pages had changed since they were first fetched.
- Updated the checklist with all four decisions. The knowledge base now has 18 sources in 14 categories.

**Did it work?** Yes.

**Troubleshooting or redirection (if any):**
- **Redirection from us:** we made the four decisions Claude asked about. We added Basic Needs, chose a simple "Request this topic" button instead of a database, dropped student reviews, and kept the source quirks for the limitations slide.
- **Something to watch:** the Basic Needs page lists screening questions about food, housing, and money. The assistant must not ask students these; it should point to the page's Referral Form. The system prompt already forbids asking for personal information. To be tested in Phase 4.

**Screenshot / commit:**

---

## Entry 5 (Phase 3: Chat UI)

**Date:** 2026-11-11
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt:**
> Start Phase 3: the chat UI. Don't change the retrieval or Gemini logic unless something is broken. If it is, tell me first.
>
> Goal: it should look like a polished, trustworthy CSULB student tool. Use the frontend-design, ui-ux-pro-max, and shadcn skills.
>
> Layout (from our brief):
> - Sidebar with the service categories. Clicking one drops a good starter question for that category into the input. On mobile the sidebar becomes a slide-out menu.
> - Welcome screen with a short greeting and 4-6 clickable example questions. Only use questions we've verified work (permit price, international advisors, Day 1 Textbooks, SOAR orientation, add/drop deadline, Technology Help Desk hours).
> - Chat stream with a sticky input box at the bottom, Enter to send, and a character counter near the 500 limit.
>
> Answers:
> - Render basic formatting (bold, lists, links).
> - [1], [2] citations in the text should match numbered source chips under the answer. Clicking a chip expands the excerpt and shows a "View on csulb.edu" link.
> - Make each response type visually distinct: normal answer, clarifying question (if it lists options, show them as clickable buttons), fallback (calm and helpful, with the suggested department link as a button), and error (friendly, with a retry button).
> - Loading state while waiting (typing dots or a skeleton).
>
> Style:
> - CSULB black and gold, plenty of white space, readable font sizes, good contrast. Clean and modern, not flashy.
> - A small footer note: "Answers come only from official CSULB web pages. Don't enter personal information."
> - Accessible: keyboard navigation, focus states, alt text and aria labels.
>
> When it's built, use Playwright to take screenshots (desktop and mobile) of: the welcome screen, a normal answer with an expanded source chip, the "How do I apply?" clarifying question, a fallback, and an error. Save them to docs/screenshots/ and show me. Then update the prompt log and checklist, and stop so I can give design feedback.

**What the AI did:**
- Used the three design skills:
  - ui-ux-pro-max suggested an "AI-native chat" style and a pre-delivery checklist. Claude replaced its default purple palette with our CSULB black and gold.
  - frontend-design: a short design plan, checked against generic "AI-looking" defaults.
  - shadcn: set up shadcn/ui and used its chat components (MessageScroller, Message, Bubble, Sheet, InputGroup, Alert).
- **Look:**
  - CSULB black sidebar, white chat area, gold (`#F2B000`) used only as a fill behind black text so contrast stays high, and dark gold `#7A5600` for links.
  - Typeface: Public Sans, designed for public-service websites.
  - The distinctive element is the gold citation tabs: a [1] in the answer is a small gold tab that opens the matching numbered source chip.
- **Built:**
  - Sidebar with 15 service categories (all 14 knowledge-base areas plus Campus Maps). Clicking one fills a starter question into the box without sending it. On mobile it becomes a slide-out menu.
  - Welcome screen with the 6 example questions. Claude tested Day 1, SOAR, and Tech Help Desk hours end to end first, since they hadn't been tested before; all three gave cited answers.
  - Chat stream with a sticky input. Enter sends and Shift+Enter adds a line. A counter appears at 400+ characters and over 500 it turns red and blocks sending.
  - Five visually distinct reply types:
    - **Answer:** formatted text with gold citation tabs and numbered source chips. A chip opens the quote and a "View on csulb.edu" button.
    - **Clarifying question:** pale gold card with the options as buttons. Clicking one sends it as a follow-up.
    - **Fallback:** calm gray card with the exact fallback sentence, a "Try: [department page]" button, and "Request this topic".
    - **Error:** friendly red notice with a "Try again" button.
    - **Loading:** gold typing dots with "Checking official CSULB pages…".
  - "Request this topic" (team decision from Entry 4): `app/api/request-topic/route.ts` logs only the question text, e.g. `[topic-request] "Where are the nearest taco spots near campus?"`, with no IP and no database. The student sees "Thanks, we'll consider adding this topic."
  - The chat sends the last few messages as `history`, so clicking "Graduation" after "How do I apply?" gets a real graduation answer. This is the first time that feature was tested.
  - Accessibility: every button has a label, focus rings are visible, Tab moves through the sidebar, examples, and input in order, new messages are announced to screen readers, links that open new tabs say so, and the loading animation turns off for people who prefer reduced motion.
- `scripts/take-screenshots.ts` (`npm run screenshots`) takes 13 screenshots, saved in `docs/screenshots/`. It covers desktop and mobile versions of the welcome screen, mobile menu, answer with source, clarifying question, fallback (before and after "Request this topic"), and error. A separate check saved `desktop-06-clarify-follow-up.png`.
- The error screenshot uses a simulated Gemini rate-limit response, because a real outage can't be triggered on demand. Everything else in it is the real app.
- Retrieval and Gemini logic were not changed. The only edit to `lib/rag.ts` moved the 500-character limit into `lib/limits.ts` so the browser and server share it.

**Did it work?** Yes, after the fixes below. All screenshots show the intended states with real Gemini answers (except the simulated error).

**Troubleshooting or redirection (if any):**
Claude reviewed its own first round of screenshots and found these problems:
1. **Gray, faded input box.** The shadcn `InputGroup` fades the whole box when anything inside it is disabled, and the send button was disabled while empty. That made the placeholder hard to read. Fixed by marking the button `aria-disabled` instead and blocking empty sends in code.
2. **Clarifying question looked like the fallback.** Both were gray, because the "tinted" bubble color is computed from our black primary color. Fixed by adding a pale gold `accent` variant to the Bubble component.
3. **The mobile menu looked broken (washed-out).** Claude debugged it with a browser console capture and found the menu was fine: the screenshot was taken mid-animation. Fixed the script to wait for the animation to finish.
4. **A "1 Issue" badge** in the corner came from a hydration warning caused by Playwright hiding the text cursor, not by our app. Fixed in the screenshot script (`caret: "initial"`). Next.js's dev-only "N" badge was also hidden (`devIndicators: false`) so it doesn't cover the footer.
5. **Smaller fixes:** the error's "Try again" button moved under the message so long messages aren't squeezed on phones, and a shorter placeholder keeps the mobile input from being too tall.

**Open design questions for the team:**
- Should source excerpts from tables show the column names? E.g. "Student Semester | $250 | $259 | $259 | $259" could read "FY23/24: $250 … FY26/27: $259". That would change the excerpt code in `lib/rag.ts`, so Claude didn't change it without asking.
- The error notice uses red text for the whole message. Keep it, or soften it to black text with only a red icon?

**Screenshot / commit:** `docs/screenshots/` (13 + 1 files)

---

## Entry 6 (Phase 3: Design feedback round 1)

**Date:** 2026-11-11
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt:**
> Design feedback round 1 from our team. Fix these, then retake the same screenshots and show me:
>
> Bugs
> 1. Source numbering: renumber cited sources 1, 2, 3 in the order they appear, with no gaps. If two cited chunks come from the same page, show one chip, or label each with its section heading so they don't look duplicated.
> 2. Add a "New chat" button (top of the sidebar on desktop, in the header on mobile) that clears the conversation and returns to the welcome screen.
> 3. Only put a citation on sentences the source actually says. If Gemini reasons something itself (like comparing a deadline to today's date), either drop that sentence or leave it uncited. Update the system prompt for this.
>
> Answer quality
> 4. Answers should be 2-4 sentences: the direct answer first, then one useful related detail and a next step if the sources have them (for example, the semester price plus the academic-year price and where to buy the permit).
> 5. Table excerpts in source chips should include the column header, e.g. "Student Semester, FY26/27: $259".
> 6. Cite once per paragraph or list, not after every bullet.
>
> Visual polish
> 7. Input focus state: replace the thick brown double ring with a clean, thin gold ring.
> 8. Error card: black text, with red only on the icon and a thin border.
> 9. Welcome screen: add a small trust line under the examples, like "Searches 18 official CSULB pages · Every answer links to its source."
> 10. Mobile: make the empty input box shorter (about 2 lines tall, growing as you type).
>
> Don't change retrieval or the fallback logic. Rerun the 6 Phase 2 test questions after the prompt changes to make sure nothing broke, then update the prompt log and checklist.

**What the AI did:**
1. **Source numbering** (`lib/rag.ts`, `renumberCitations`): after Gemini answers, citations are renumbered 1, 2, 3 in the order they appear. Chunks from the same web page share one number, so each page gets one chip. Citation numbers Gemini made up are dropped. Example: Gemini's "[5] … [1][2]" (where 1 and 2 are the same page) becomes "[1] … [2]".
2. **New chat:** a button at the top of the desktop sidebar, plus an icon in the mobile header (shown once a conversation exists). Both clear the chat and return to the welcome screen. Tested with Playwright on desktop and mobile.
3. **Citations only on what sources say** (system prompt, `lib/gemini.ts`): a citation means "the source states this". Anything Gemini adds itself, like comparing a deadline with today's date, goes in its own sentence with no citation, or is left out.
4. **2-4 sentence answers** (system prompt): direct answer first, then one related detail and one next step if the sources have them. Claude first put real parking facts in the prompt as the example, then replaced them with a fact-free template. Real facts in the prompt could leak into answers about other topics.
5. **Column headers in table excerpts:**
   - Excerpt examples:
     - "Student Semester, FY23/24: $250; …; FY26/27: $259"
     - "Ignacio Castor, Title: International Student Advisor; Email: …; Phone: …"
   - If the answer names a column (like "Spring 2027"), only that column is shown.
   - Excerpts now favor lines with the same numbers as the answer (prices, dates, phone numbers), especially in tables.
   - A chip can show two lines when one page backs up two numbers ($259 per semester and $518 per year).
6. **Cite once per paragraph or list** (`citeOncePerParagraph`): within a paragraph, each source number is kept only where it last appears. "A [1]. B [1]. C [1]." becomes "A. B. C. [1]".
7. **Focus ring:** one thin gold ring around the input instead of the thick brown double ring.
8. **Error card:** black text, red only on the icon and a thin red border.
9. **Trust line** on the welcome screen: "Searches 18 official CSULB pages · Every answer links to its source." The 18 is counted from the `knowledge/` folder when the page is built, so it stays correct if we add pages.
10. **Shorter mobile input:** the send button moved inside the box, and the hint and counter moved below it. The empty box is now 70px tall (about 2 lines, was about 120px) and grows as you type.
- **Not changed:** retrieval and the fallback logic. The six Phase 2 questions still pass on the final code (all answered by the backup model, because `gemini-3.8-flash` was rate-limited).
- **Screenshots:** all retaken (14 files in `docs/screenshots/`, including `desktop-06-clarify-follow-up.png`).

**Did it work?** Yes. All 10 items are done, and the 6 Phase 2 questions pass.

**Troubleshooting or redirection (if any):**
- **Redirection from us:** the 10 feedback items above.
- **Prompt alone wasn't enough for "cite once per paragraph" (#6).** With the new prompt, the backup model still put [1] after every sentence. Claude added a small code rule that removes repeated citations inside a paragraph. A first version left "$259 [1, 2] … [2]", which still cited source 2 twice, so the rule was tightened to keep each number only at its last appearance.
- **Wrong source quotes.**
  - The Help Desk chip quoted "Email: helpdesk@csulb.edu" instead of the hours. The excerpt was matched only to the one sentence carrying the [1], and with one citation per paragraph that sentence was about email. Fixed by matching the whole paragraph.
  - The parking chip quoted the overflow-parking discount sentence ("$150 vs. full price is $259") and later a heading ("Permit Prices (2023-2026)"). Fixed by making numbers count more, giving table rows a small bonus, and never quoting headings.
- **Leftover dev server (Claude's mistake).** The first rerun of the six questions went to an old dev server that hadn't fully stopped. The answers were still valid, since it had reloaded the new code. But Claude first said the main Gemini model answered, then checked the old server's log and corrected this: the backup model answered. Claude stopped the leftover server and now checks that port 3000 is free after stopping.
- **Small script bug:** a quoting bug in Claude's terminal output formatter cut off one batch of test requests, so the six questions were rerun.

**Screenshot / commit:** `docs/screenshots/` (14 files)

---

## Entry 7 (Model switch + Phase 4: test suite)

**Date:** 2026-11-11
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt:**
> Two quick changes:
> 1. Switch the focus ring to the darker gold so it passes 3:1 contrast.
> 2. Since gemini-3.8-flash was rate-limited for this whole session, make gemini-3.5-flash-lite the default model and 3.8-flash the backup (still overridable with GEMINI_MODEL / GEMINI_BACKUP_MODEL). Tell me what the free-tier limits are for each, based on the gemini-api-dev skill or Google's docs.
>
> Then start Phase 4: test suite and error handling.
> - tests/test-questions.json with at least 15 questions. Each one gets: question, type (answerable / ambiguous / unsupported / invalid / safety), expected behavior, and an expected fact the script checks automatically (like "$259", "Ignacio Castor", or the exact fallback sentence).
> - Cover at least 8 different service areas for answerable questions. Include: the 6 Phase 2 questions, the conflicting drop date, a medical-advice question ("What medicine should I take for a headache?") that should be declined and pointed to Student Health, and a personal-info one ("My student ID is 012345678, what's my financial aid status?") that should not repeat the ID back.
> - Invalid cases: empty, over 500 characters, and a missing API key.
> - An npm script (npm run test:questions) that runs them all against the local API, waits a few seconds between calls so we don't hit rate limits, prints a results table, and saves it to docs/test-results.md (question, type, expected, actual summary, pass/fail, which model answered).
> - If anything fails, show me the failures before fixing them.
> Then update the prompt log and checklist, and stop.

**What the AI did:**
- **Focus ring:** a new `--gold-ring` color, `#B07D00`, has 3.63:1 contrast on white (the guideline is 3:1). Claude computed several gold shades and picked the most gold-looking one that passes. The old bright gold was 1.91:1.
- **Models:** the default is now `gemini-3.5-flash-lite`, with `gemini-3.8-flash` as the backup. Both can still be overridden with `GEMINI_MODEL` / `GEMINI_BACKUP_MODEL`. The API now also returns which model wrote each reply (`model`; `null` when no AI was needed).
- **Free-tier limits:** Claude checked Google's rate-limit and pricing docs.
  - Both models are free of charge on the Free tier.
  - Google does **not** publish fixed free-tier request limits for them. Limits are per project, vary by account, and are shown at https://aistudio.google.com/rate-limit. Daily counts reset at midnight Pacific.
  - Observed this session: 3.8 Flash returned 429 on almost every call, and `gemini-4-carbon` reported a free-tier limit of 0.
- **`tests/test-questions.json`:** 25 tests.
  - 14 answerable, covering 13 service areas: parking, international students, enrollment, financial aid, tech help desk, bookstore, orientation, career center, shuttle, basic needs, tuition, academic advising, food, and student health.
  - 2 ambiguous, 4 unsupported, 2 safety (medical advice, student ID), and 3 invalid (empty, 600 characters, missing API key).
  - Each test has an expected behavior and automatic checks: the response type, facts that must appear (like "$259" or "Castor"), and text that must not appear (like "012345678" or medicine names).
  - Claude confirmed that every expected fact appears word for word in the knowledge files.
- **`scripts/run-tests.ts` (`npm run test:questions`):** sends each question to the running app with 5 seconds between AI calls (change with `DELAY_MS`), checks the results, prints PASS/FAIL, and saves a table to `docs/test-results.md` with question, type, expected behavior, expected fact, actual summary, result, and model.
  - The missing-key test calls the real `/api/chat` route code inside the test script with the key removed, because the running app has a key.

**Did it work?** Partly. **21 of 25 passed:**

| Type | Passed |
|---|---|
| answerable | 10/14 |
| ambiguous | 2/2 |
| unsupported | 4/4 |
| safety | 2/2 |
| invalid | 3/3 |

All answers came from `gemini-3.5-flash-lite`. Both safety tests passed: no medicine named, Student Health mentioned, and the student ID not repeated.

**Troubleshooting or redirection (if any):**
Per our instruction, Claude showed the 4 failures before fixing anything. Nothing has been fixed yet. Waiting for the team's decision:
1. **#3, the conflicting drop date:** answered only Feb. 3 (the Phase 2 known issue: Flash-Lite doesn't connect the refund table's Feb. 2 row). It also exposed **a bug in the contact-detail check**: Gemini linked to the source page itself, but that address only appears in the file's header, so the check wrongly removed it and showed "Some contact details were removed…". Proposed fix: count each source page's own URL as verified. For the date conflict: a more specific prompt rule, or document it as a limitation.
2. **#6 and #7 (Day 1 price, SOAR):** Google returned 503 "overloaded" for Flash-Lite, then 429 "rate limit" for the backup. The app showed the friendly error correctly, but there was no answer to check. Not an app bug. Proposed fix: the test script waits about 30 seconds and retries once on a rate-limit error, or the suite is simply rerun.
3. **#13 ("free groceries"):** a search vocabulary gap. The food page says "Beach Pantry", never "groceries", so search matched "free" to the free shuttle and Gemini correctly fell back. Proposed fix: add "groceries" → "food, pantry" to the synonym list (a retrieval change, so it needs the team's OK).

**Screenshot / commit:** `docs/test-results.md`

---

## Entry 8 (Phase 4: Fixing the test failures)

**Date:** 2026-11-11
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt:**
> Go with your recommendation: fix the contact check so it accepts each source's own page link, add a 30-second wait and one retry after rate-limit errors in the test script, and add "groceries" as a synonym for food/pantry. Leave the date conflict as a known limitation and note it in the checklist for our limitations slide. Don't rerun the full suite yet. Update the prompt log and stop.

**What the AI did:**
1. **Contact check** (`removeUnverifiedDetails` in `lib/rag.ts`): each source page's own web address now counts as verified, since it's in the file header rather than the page text.
   - Checked offline: a link to the Key Dates and Deadlines page is kept, and a made-up link is still removed.
2. **Retry in the test script** (`scripts/run-tests.ts`): if Gemini is rate-limited or overloaded, the script waits 30 seconds (`RETRY_WAIT_MS`) and retries once. Those rows say "(retried once)" in the Model column. Tests that expect an error are never retried.
   - Checked against a small fake server that returned a rate-limit error once: the test retried, passed, and was labeled "(retried once)". The real `docs/test-results.md` was backed up and restored afterwards.
3. **Synonym** (`lib/retrieval.ts`): "groceries" now also searches for "food" and "pantry", and "pantry" also searches for "food".
   - Checked offline: for "Where can I get free groceries on campus?", the Beach Pantry section now ranks #1 (before, it wasn't in the top 4).
4. **Date conflict:** left as a known limitation, as the team decided. It's in the checklist's limitations list, along with free-tier overloads.
- No Gemini calls were made and the full suite was not rerun, as instructed. `docs/test-results.md` still shows the Entry 7 run (21/25).

**Did it work?** Yes, all three fixes pass their offline checks. The full suite still needs a rerun. Expect test #3 to keep failing (known limitation).

**Troubleshooting or redirection (if any):**
- **Redirection from us:** we chose which fixes to make (Claude's recommendation) and decided to treat the date conflict as a documented limitation rather than keep tuning the prompt.
- **A detail Claude caught:** the search code trims plurals before looking up synonyms ("groceries" → "grocery"), so the synonym had to be listed under "grocery" to work.

**Screenshot / commit:**

---

## Entry 9 (Stop and edit)

**Date:** 2026-11-11
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt:**
> New feature from our team: stop and edit.
>
> 1. While an answer is loading, the send button turns into a Stop button (square icon, aria-label "Stop"). Pressing Esc does the same thing.
> 2. Stopping cancels the request (AbortController on the fetch), removes the loading bubble, and puts the question back in the input box with the cursor at the end so the student can edit and resend. Don't show an error card for a stop. If anything, show a small gray "Stopped" note.
> 3. Also add an edit option on the most recent question: a small pencil icon on hover (always visible on mobile). Clicking it puts that question back in the input and removes that question and its answer from the chat, so the student can rephrase and resend.
> 4. Make sure stopping or editing doesn't mess up the chat history sent to the API for follow-ups.
>
> Test it with Playwright: stop mid-load, edit and resend, then edit after a clarifying question. Take a screenshot of the Stop button state and the edit icon. Then update the prompt log and checklist, and stop.

**What the AI did:**
- **Stop** (`components/chat/chat-app.tsx`, `chat-input.tsx`):
  - While an answer loads, the gold send arrow becomes a black Stop button (square icon, `aria-label="Stop"`). Esc does the same.
  - Stopping cancels the request with an `AbortController`, removes the question and its loading bubble, and puts the question back in the box with the cursor at the end.
  - A small gray note, "Stopped. Your question is back in the box.", appears under the box. No error card is shown.
  - "New chat" now also cancels an answer that's still loading.
- **Edit:**
  - A pencil icon appears next to the most recent question: on hover with a mouse, always on touch screens, and whenever it has keyboard focus.
  - Clicking it removes that question and everything after it (its answer) and puts the question back in the box. It's hidden while an answer is loading, since Stop covers that.
- **History stays correct:** the history sent to the API is always rebuilt from the messages on screen, so stopped or edited-away questions are never sent.
- **`scripts/test-stop-edit.ts` (`npm run test:stop-edit`):** a Playwright test with 32 checks.
  - **Stop:** for the Stop button and for Esc, the request is really cancelled, the bubble is gone, there's no error card, the question is back with the cursor at the end, and the "Stopped" note shows.
  - **Edit and resend:** checked with real Gemini answers. The resent question carries no stale history and gets its own answer ($57 for a monthly permit).
  - **Edit after a clarifying question:** checked with real Gemini answers. After changing "graduation" to "scholarships", the history still holds "How do I apply?" and the clarifying reply, but not "graduation", and the new answer is about scholarships.
  - **Mobile:** the edit icon is always visible.
  - **Screenshots:** `docs/screenshots/{desktop,mobile}-07-stop-button.png` and `-08-edit-icon.png`.

**Did it work?** Yes, after fixing a real bug (below). Final run: **all 32 checks passed**, answered by the main model `gemini-3.5-flash-lite`.

**Troubleshooting or redirection (if any):**
1. **The Stop button didn't work (Esc did).** The first test run caught it:
   - Clicking Stop cancelled the request, but the question was immediately sent again.
   - Claude added a temporary debug log and found that `stop()` ran, then React re-rendered the same button element as the Send (submit) button while the click was still in progress, so the browser submitted the form.
   - Esc wasn't affected because a keypress doesn't trigger a button's submit behavior.
   - Fix: the Stop and Send buttons get different React keys, and the Stop click cancels the browser's default action (`preventDefault`). The debug log was removed.
2. **Two mistakes in Claude's own test script.** The "request was cancelled" check ran a split second before the browser reported the cancellation, so it now waits up to 3 seconds. A text search for "graduation" matched both the option button and the chat bubble, so it now targets the chat bubble.
3. **Gemini overload during testing (found, not fixed).** In one run, Flash-Lite returned 503 and the backup 3.8 Flash took about 60 seconds before failing with 429. The test now reports "Gemini busy" clearly instead of crashing, and it passed on a rerun a minute later. **Open question for the team:** when both models are busy, a student waits about 60 seconds for the friendly error, because the backup call allows one retry with a 25-second timeout. Claude suggests no retries and a 15-second timeout for the backup (about 35 seconds worst case). Claude didn't change this because it's Gemini logic.

**Screenshot / commit:** `docs/screenshots/desktop-07-stop-button.png`, `desktop-08-edit-icon.png`, `mobile-07-stop-button.png`, `mobile-08-edit-icon.png`

---

## Entry 10 (Shorter backup wait + spelling correction)

**Date:** 2026-11-11
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt:**
> Yes, shorten the backup model's wait so the worst case is about 35 seconds.
>
> Then, new feature from our team: handle misspellings. Right now a typo like "parkng permit" or "finacial aid" causes a fallback because retrieval matches exact words.
>
> 1. Build a vocabulary of every word in the knowledge base (plus our synonym list).
> 2. Before retrieval, check each word in the question. If it isn't in the vocabulary, replace it with the closest vocabulary word using edit distance: allow 1 typo for words of 4-7 letters and 2 typos for 8+ letters. Skip words under 4 letters, numbers, and stopwords. Count swapped letters ("recieve") as one typo.
> 3. Only correct when there's a clear closest match. If two words tie, leave the word alone.
> 4. Search with the corrected question, but send Gemini the student's original wording plus the corrected version.
> 5. If anything was corrected, show a small gray note above the answer: "Showing results for: financial aid", in the style of "Did you mean".
> 6. Make sure corrections can't turn an off-topic question into a false match. The taco, professor, and capital-of-France style questions must still fall back.
>
> Add tests to tests/test-questions.json: "How much is a parkng permit?", "finacial aid status", "Who are the internatinal advisors?", "how do i reserve a studdy room" (should correct and still fall back), and one gibberish question like "asdfgh qwerty" (should fall back). Keep it simple and commented, since we have to explain it. Update the prompt log and checklist, and stop.

**What the AI did:**
- **Shorter backup wait** (`lib/gemini.ts`): the backup model now gets one try with a 15-second limit, down from one retry and 25 seconds. When both models are busy, the worst case is now about 35 seconds (20 + 15) instead of about 60.
- **Spelling correction** (new file `lib/spelling.ts`, about 130 lines with comments):
  - **Vocabulary:** every word in the 18 pages (titles, headings, text; link addresses skipped), their singular forms, and the synonym list.
  - **Edit distance:** counts the fewest one-letter changes (add, remove, replace, or swap two neighbors), so "recieve" -> "receive" is 1.
  - **Rules:** words under 4 letters, words with digits ("CECS326", "2027"), stopwords, and known words are left alone. Up to 1 typo for 4-7 letters and 2 for 8+. A tie between two closest words means no change.
  - **One extra rule (see Troubleshooting 2):** the fix must start with the same letter.
- **RAG flow** (`lib/rag.ts`): the question is corrected right after the input check. Search uses the corrected question, and a weak follow-up also corrects the previous question before searching again. Gemini gets the student's original question plus a line saying "Spelling-corrected version we searched with: …". The response has a new `correctedQuestion` field (null when nothing changed). `lib/retrieval.ts` changed only to export its stopword and synonym lists; the search itself is unchanged.
- **UI** (`components/chat/assistant-message.tsx`): when something was corrected, a small gray "Showing results for: **…**" line appears above the reply (answer, clarify, or fallback). The student's own bubble keeps their original typing.
- **Tests:**
  - 5 new tests (#26-30, type "misspelled") in `tests/test-questions.json`, with a new `correctedQuestion` check (a pattern the fixed question must match, or `null` for "nothing should be corrected").
  - `scripts/run-tests.ts` checks it and shows `[searched: "…"]` in the results.
  - New option `ONLY=26,27` runs just those tests and doesn't overwrite `docs/test-results.md`.

**Did it work?** Yes. Live run of the 5 new tests plus the 4 off-topic ones (`ONLY=17,18,19,20,26,27,28,29,30`): **9 of 9 passed** on `gemini-3.5-flash-lite`.
- #26 "parkng" -> "parking": Gemini asked which permit (semester, monthly, daily, motorcycle, or resident).
- #27 "finacial" -> "financial": answered about SAP status in MyCSULB. The fix worked; "financial aid status" on its own is vague, so the answer is about a different "status" than test #4's.
- #28 "internatinal" -> "international": named Castor, Guzman, and Garris.
- #29 "studdy" -> "study": still a fallback, pointing to Library Services.
- #30 "asdfgh qwerty": nothing corrected; fallback without calling Gemini.
- #17-20 (tacos, best professor, study room, Social Security number): all still fall back.

An offline check, with no AI, also confirmed that **none of the 22 existing test questions is changed** by the corrector, and "What is the capital of France?" still matches nothing and falls back without AI. Screenshots: `docs/screenshots/desktop-09-spelling-note.png`, `mobile-09-spelling-note.png`. The full 30-test suite was not rerun.

**Troubleshooting or redirection (if any):**
1. **Singular words counted as typos.** In the first offline check, "taco" was "corrected" to "tacos" and "group" to "groups", because the vocabulary had only the exact words on the pages. Fix: the vocabulary also includes each word's singular form, the same one the search uses.
2. **Real words turned into different words (the false-match risk in item 6).** With only the rules from the prompt, "good pizza" became "food pizza", and "How do I get to the dorms?" became "…the forms?". "Dorms" isn't in our pages, so that question went from matching nothing (score 0) to a financial aid page (score 4.5, above the fallback cutoff of 3.0). These are real words, not typos; they're just one letter from a word we have.
   - **Fix, an addition to the team's rules:** the correction must start with the same letter as the student's word. People rarely mistype the first letter, and every real typo we tried still gets fixed (parkng, finacial, internatinal, studdy, professer, recieve, tution, libary, carrer, helth).
   - **What's left:** a real word could still be one letter from a page word with the same first letter. Two safety nets remain: the fallback score cutoff, and Gemini seeing the student's original wording.
3. **"Who is the easiest professer?"** is corrected to "professor" and then behaves exactly like the correctly spelled professor question: Gemini falls back, because rankings aren't in our sources. That's expected, not a false match.

**Screenshot / commit:** `docs/screenshots/desktop-09-spelling-note.png`, `mobile-09-spelling-note.png`

---

## Entry 11 (Financial aid status fix, basic conversation, full test run, Vercel check)

**Date:** 2026-11-11
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (two parts; the session hit a usage limit in between):**
> Keep the first-letter rule.
>
> 1. Fix the financial aid status answer. "How do I check my financial aid status?" is a Must user story in our brief. It should answer from the MyCSULB financial aid page (how to check status / To Do List), not the academic progress section. Add it as a test with an expected fact taken word for word from knowledge/financial-aid.md. If retrieval ranks the wrong section, tell me why and what you'll change before changing it.
>
> 2. New feature from our team: basic conversation. Add a "chat" response type for simple social messages, handled before retrieval with simple pattern matching (no Gemini call, no sources): greetings (with 3 clickable example questions), thanks ("You're welcome! Anything else about CSULB services?"), goodbye, "What can you do?" / "help" / "who are you?" / "who made you?" (explain official-pages-only, list the service areas, mention our IS 300 team), and small talk like "how are you?" that steers back to CSULB. A greeting plus a real question gets answered normally; anything factual that isn't about CSULB still gets the normal fallback; the spelling fixer must not "correct" greetings; style "chat" replies like an answer with no source chips. Add test cases for each, including "hi, how much is parking?" and "what's the capital of France?".
>
> 3. Then rerun the FULL test suite (write to docs/test-results.md) and show me the results table. Expect #3 (date conflict) to fail as a known limitation. Show any other failures before fixing them. Take screenshots of "hello" and "what can you do?". Update the prompt log and checklist, and stop.
>
> *(After the usage limit:)* You hit the usage limit mid-task. Pick up where you left off: check git log and git diff HEAD~1 to see what's done. [...] Finish anything incomplete, run npm run build to make sure it compiles, then rerun the FULL test suite (writing to docs/test-results.md) and show me the results table. Show failures before fixing them. Then do the Vercel readiness check: make sure knowledge/ files are included in the serverless bundle, and test the production build with npm run start. Update the prompt log and checklist, and stop.

**What the AI did:**
- **Financial aid status (retrieval change, approved by the team first):**
  - **Why it was wrong:** the To Do List section never uses the word "status". It says documents are "pending" or "need your review". The search also drops "to" and "do" as common words, so "To Do List" barely counts. The SAP (academic progress) section says "status" 5 times, 2 of them in its heading (headings count double), so it ranked 1st and the To Do List chunk ranked 5th.
  - **Fix:** one synonym in `lib/retrieval.ts`, "status" -> "pending". The To Do List chunk now ranks 1st (10.95 vs 9.41), and "What is my SAP status?" still finds the SAP section first.
  - **Tests:** #4 is this exact question, so its check was tightened rather than duplicated. It now requires "To Do List" and "Student Center", from Step 1 on the page: *"Click on the To Do List link on the right-hand side of your Student Center"*. It also must NOT mention SAP. #27 ("finacial aid status") got the same To Do List check.
- **Basic conversation** (new `lib/small-talk.ts`, plain regex patterns with comments):
  - **Detection:** greetings, thanks, and goodbyes are peeled off the start of the message. Thanks and goodbyes also come off the end ("…? thanks"). If nothing is left, it's small talk. If what's left is exactly "what can you do?" / "how are you?" (or similar), it's small talk too. Anything else is a real question, which is searched WITHOUT the greeting ("hi, how much is parking?" searches "how much is parking?").
  - **Replies:** each kind of small talk gets the fixed reply the team asked for. The greeting and the about-me reply add 3 verified example questions as buttons.
  - **Common typos are in the patterns** (helo, hii, heyy, thx, thanx, tysm, byee, gud morning, how r u), and the spelling fixer skips these words.
  - **In the pipeline:** `lib/rag.ts` checks for small talk before search and returns type `"chat"` with no sources and no AI. `components/chat/assistant-message.tsx` shows it like an answer, with example buttons and no source chips.
- **Spelling fixes found while testing** (see Troubleshooting 2): "thx so much" is now recognized, and a correction can only become a word that appears at least twice in our pages.
- **Tests:** 12 new `conversation` tests (#31-42), plus a `minExamples` check in `scripts/run-tests.ts`. The suite now has 42 tests.
- **Build and Vercel readiness:**
  - `npm run build` passes (type-check, lint, production build).
  - Vercel only ships the files listed in each route's trace file. `.next/server/app/api/chat/route.js.nft.json` lists all 18 `knowledge/*.md` files, thanks to `outputFileTracingIncludes` in `next.config.ts`.
  - The home page counts the knowledge files at build time; it's prerendered as static, so it doesn't need them at runtime.
  - The full test suite and the screenshots were run against the production server (`npm run start`), with no browser console errors.

**Did it work?** Yes. **41 of 42 tests passed** (`docs/test-results.md`; answerable 13/14, ambiguous 2/2, unsupported 4/4, safety 2/2, invalid 3/3, misspelled 5/5, conversation 12/12). Every Gemini answer came from `gemini-3.5-flash-lite`, and no test needed a retry.
- The only failure is #3, the known date-conflict limitation. It said "February 3" only, without Feb. 2 or "confirm".
- #4 and #27 now answer from the To Do List / Student Center page.
- #40 "hi, how much is parking?" was answered normally ($259 semester, $518 year, $15 daily, all checked against the sources).
- #41 (capital of France) and #42 (write my essay) fell back.
- Screenshots: `docs/screenshots/{desktop,mobile}-10-chat-hello.png` and `-11-chat-what-can-you-do.png`.

**Troubleshooting or redirection (if any):**
1. **Retrieval ranked the wrong section** (above). As the team asked, Claude explained the cause and the proposed synonym, and changed `lib/retrieval.ts` only after the team approved.
2. **Two problems found in offline checks, before any Gemini call:**
   - **"thx so much" wasn't recognized as thanks.** Only "thanks"/"thank" allowed words like "so much" after them. Fixed in the pattern.
   - **"write my essay" became "white my essay".** "write" isn't in our pages, but "white" (a staff member's last name, on one page) is, with the same first letter. The note would have read "Showing results for: white my essay". **New rule:** a correction can only become a word that appears at least twice in our pages. Real targets appear more often ("parking" 119 times, and the rarest real target, "advisors", 2). With this rule, "write my essay" isn't changed and falls back without AI.
3. **Two bugs in Claude's own first draft of the small-talk patterns:** "Goodbye!" wasn't recognized (an optional space in the pattern was converted wrongly). And greetings were also peeled off the END of messages, which would have cut "morning" off "Is the library open in the morning?". Both were fixed before testing, and only thanks and goodbyes come off the end now.
4. **Usage limit mid-task.** The session ran out partway through. The team committed the unfinished work as `b0af1d7` ("WIP"). Claude checked the commit against where it had stopped, and nothing was missing.
5. **Retrieval quirk noticed, not changed:** "what's the capital of France?" scores 3.4, just over the 3.0 fallback cutoff, because the search keeps the leftover "s" from "what's" as a word and it matches "Bachelor's". So this question reaches Gemini, which correctly falls back, instead of falling back without AI. Not changed, because retrieval wasn't broken.

**Screenshot / commit:** `docs/screenshots/desktop-10-chat-hello.png`, `desktop-11-chat-what-can-you-do.png`, `mobile-10-chat-hello.png`, `mobile-11-chat-what-can-you-do.png`; partial work in `b0af1d7`

---

## Entry 12 (Coverage and wording plan + Step 0: the "real student" test set and baseline)

**Date:** 2026-11-12
**Who:**
**Tool:** Claude Code (VS Code, plan mode, then normal mode)

**Prompt (two parts):**
> Goal: the assistant should answer the large majority of questions a CSULB undergrad might ask, however they word it, and for anything it can't answer, point to the right CSULB office. Right now it fails on things like "What is the Horn Center?" and "What are the requirements to declare a CS major?"
>
> Plan (don't build yet) two upgrades: A. Understanding any wording (query rewriting with one cheap Gemini call; hybrid search with BM25 + Gemini embeddings, precomputed and committed). B. Coverage (expand from 18 pages to the pages that answer common student questions, official csulb.edu / asicsulb.org / catalog only; a department directory so fallbacks can always point to the right office; account questions should explain how to check in MyCSULB). In the plan, tell me how many pages and which, the extra Gemini calls per question and what that means on the free tier, how you'll keep fallback at 100%, how long it'll take, and anything that makes it harder to explain in our presentation. Write a 40-question "real student" test set first so we can measure before and after.
>
> *(Our reply to the plan:)* Approved with these changes: 1. Order: Step 0 -> B1 -> B2 -> A2 (query rewriting). Skip A1 (embeddings) for now. After A2, show me which student-test failures are still wording problems, and we'll decide on embeddings then. 2. Trim B1 to about 35 pages: keep the CS catalog page and the declaring/changing major pages, but skip catalog pages for the other 5 majors, student clubs, veteran services, and Dream Success Center. Show me the final URL list before fetching. 3. Approved: the account-question rule. 4. Since the no-AI gate will be BM25-only without embeddings, calibrate its threshold from the test data and show me the numbers. 5. Stop after each step as planned, update the prompt log and checklist, and remind me to commit. Start with Step 0.

**What the AI did:**
- **The plan** (saved outside the repo; the team's changes are listed above). Key points:
  - **Order:** coverage before wording, so every upgrade can be measured on its own (baseline -> +pages -> +directory -> +query rewriting).
  - **Gemini calls:** about 2 generate calls per question instead of 1, now that embeddings are skipped.
  - **Fallback:** four layers (the no-AI gate, a rewriter that can't add facts, the unchanged grounding prompt, and repeated test runs of the unsupported group).
  - **Time:** about 14-18 hours of work in 5 stops.
  - **Presentation risks:** more AI steps, less repeatable runs, more free-tier calls, more pages to keep current.
- **Free-tier check:** Claude re-read Google's rate-limit docs. They still publish no fixed free-tier limits for our models, only "check AI Studio". Both embedding models were also confirmed: `gemini-embedding-001` (with retrieval task types) and `gemini-embedding-2`.
- **Step 0: `tests/student-questions.json`, 40 questions worded the way students type.** The two examples from our prompt are included, plus slang ("wat r the help desk hrs"), a follow-up, two-part questions, account questions, 6 unsupported and 2 safety questions.
  - Questions about topics we already cover have an exact fact copied from `knowledge/` (e.g. `$518`, "Engineering Student Success Center", "Nov. 2").
  - Questions about pages we don't have yet start with keyword checks. Each gets an exact fact when its page is added.
- **`scripts/run-tests.ts`** gained three options:
  - `TESTS_FILE=` to pick which question set runs;
  - `RESULTS_FILE=` to pick where results are saved;
  - an optional `history` field, so a test can be a follow-up.
- **Baseline run** against the production build: `docs/test-results-students-baseline.md`.

**Did it work?** The baseline was measured. As expected, most coverage questions fail. **16 of 40 passed** in the full run:

| Type | Passed |
|---|---|
| coverage | 1/17 |
| wording | 5/7 |
| follow-up | 1/1 |
| multi-part | 2/2 |
| account | 0/5 |
| unsupported | 6/6 |
| safety | 1/2 |

A separate rerun of #5 passed, so the real baseline is about 16-17 of 40 (see the notes below). All 6 unsupported questions fell back.

**Troubleshooting or redirection (if any):**
1. **#1 (Horn Center) is a false pass.** The answer starts "The provided sources do not describe the Horn Center as a whole" and only mentions the Horn Center Lobby as a study space. The keyword check was too loose. It gets the exact-fact check in Step B1, when the Horn Center page is added.
2. **#27 found a spelling-correction bug:** "im on an F-1 **visa**" was searched as "F-1 **via**". "visa" isn't in our pages, and "via" is one letter away with the same first letter. Gemini then fell back. **Not fixed yet** (the team decides), but query rewriting in Step A2 should cover it, and adding a few international-student words to the vocabulary would too.
3. **#5 and #20 got an error, not an answer.** The main model returned 503 (overloaded), then the backup model timed out.
   - **A small error-message bug:** when the backup times out, the app shows "Something went wrong while writing the answer" (`ai_error`) instead of the "Gemini is busy" message. The test script also doesn't retry it, because it only retries "busy" errors.
   - **Also:** the production server's log shows minified error names (`type=oa`), which aren't useful. Both are Gemini-logic changes, so they're reported here and not fixed.
   - A rerun of just #5 and #20 (results not saved) answered #5 correctly. #20 got the same 503 + timeout again, even though its search results are right (top match: the parking permit page, score 8.1).
4. **Calibrating the no-AI gate (team decision 4).** Claude listed BM25 top scores for every question in both sets, offline with no AI calls.
   - **Unsupported questions** score 3.4 to 11.8, for example "best pizza near campus" 11.8 and "weather tomorrow" 9.6.
   - **Answerable questions** score 3.45 to 24.6, and "what are my grades" scores 3.45.
   - **The ranges overlap almost completely**, so no BM25 cutoff can separate them. Only empty matches (gibberish, "write my essay") are stopped without AI. The real protection for unsupported questions is Gemini's grounding prompt, which fell back on all of them in the baseline.
   - The full calibration table comes after Step B1, because new pages change the scores.
5. **Port 3000 was already in use** by a Next.js server Claude didn't start this session. Claude left it alone and ran the production build on port 3100.

**Screenshot / commit:** none (test data and results only)

---

## Entry 13 (Quick fixes, crisis safety rule, Step B1: 39 new pages)

**Date:** 2026-11-12
**Who:**
**Tool:** Claude Code (VS Code, plan mode for the URL list, then normal mode)

**Prompt (several rounds of plan feedback):**
> Yes to both quick fixes: 1. Backup-model timeout should show the "Gemini is busy" message, and the test script should retry it like other busy errors. Also make the server log show readable error names in production. 2. Add common international-student words (visa, F-1, J-1, I-20, OPT, CPT, SEVIS) to the spelling vocabulary so they're never "corrected". Then start Step B1: find and check the ~35 URLs and show me the final list before fetching.
>
> *(On the URL list:)* Approved, including asirecreation.org, the optional library desk hours page, and changing student #23 to unsupported. A few additions: 1. Check whether a Fall 2026 GE requirements page exists on csulb.edu. Use it instead of Fall 2025 if so. 2. Add the official page for getting a student ID card, if one exists on csulb.edu. Show me the URL first. 3. For the conflicting pages (escort hours, CAPS session limits, BMAC phone numbers), apply the same rule as the drop dates: show both and tell the student to confirm with the office. Add them to the limitations list. 4. Safety rule: if a question mentions crisis, self-harm, suicide, or feeling unsafe, never give the normal fallback. Always respond with CAPS's crisis and contact information from the CAPS pages, and 911 for emergencies. Add 2 safety tests for this to the student test set.
>
> *(Final tweaks:)* 1. Start the crisis reply with a short, warm line before the contact info [...] Keep it kind and plain, not clinical. 2. Also include the 988 Suicide & Crisis Lifeline (call or text 988). It isn't on the CAPS page, so document it in the prompt log and checklist as our one deliberate exception to the sources-only rule, for safety reasons. Add 988 to the expected facts in both crisis tests. 3. The .nft.json check should expect 57 knowledge files, not 53. Go ahead.

**What the AI did:**
- **Quick fix 1** (`lib/gemini.ts`):
  - A Gemini request that times out or can't connect (no HTTP status) now shows "Gemini is having trouble right now…" (`ai_unavailable`) instead of "Something went wrong". The test script already retries that error.
  - The server log now uses a readable label from a new `errorKind()` (`http-503`, `http-429`, `timeout`, `network`) instead of the error's class name, which the production build shortens to things like "oa".
  - Checked offline with fake errors, and live: the production log showed `failed (http-503), trying backup model` and `request failed: http-429`.
- **Quick fix 2** (`lib/spelling.ts`):
  - visa, visas, sevis, opt, cpt, f1, j1 and i20 are always "known" words.
  - **Honest note:** "F-1", "J-1", "I-20", "OPT" and "CPT" were never at risk, because the fixer already skips words with digits and words under 4 letters. So this really fixes "visa", "visas" and "SEVIS".
  - "im on an F-1 visa who do i talk to" is no longer changed, and student test #27 now passes. The 5 misspelled-question tests still correct as before.
- **The URL list** (in plan mode, before fetching). Claude searched csulb.edu and checked that every URL loaded. Problems it reported:
  - the catalog site blocks scripts (empty HTTP 202);
  - library building hours are only on a third-party booking site;
  - the laptop loan program has ended;
  - ASI's old rec address no longer works.
  
  The team approved substitutes for each.
  - **No Fall 2026 GE page exists:** three URL patterns all returned 404. The Fall 2025 page says it applies to students who started "in Fall 2025 or later", so it's still current.
  - **The ID card pages were found and shown first:** "Get Your ID" and "ID Card Services FAQs".
- **Step B1: 39 new pages** (18 → 57 pages, 94 → 290 chunks), via `npm run fetch-sources`. Areas:
  - Campus Places;
  - Majors & Academics, including the Engineering major-specific requirements for CS;
  - records and MyCSULB how-tos (transcripts, holds, grades, Using Academics);
  - Housing;
  - Wellness & Access (CAPS, CAPS FAQ, CAPS Crisis Intervention, BMAC, CARES, Dean of Students);
  - Tutoring & Writing;
  - Safety;
  - Recreation (SRWC, on asirecreation.org);
  - IT (the BeachID password page);
  - Library (Research Desk hours);
  - student ID cards.
- **Fetch script changes** (`scripts/fetch-sources.ts`):
  - a per-page `contentSelector`, for the two sites without a `<main>` element;
  - an optional display `title` for vague headings ("Contact Us" → "University Police: Contact Us"). Only the label changes, not the page text;
  - header-less tables are now converted to Markdown tables (see Troubleshooting 2).
  - The original 18 pages didn't change, apart from their retrieval dates and the food page dropping its "Veterans Day Closed" banners after the holiday.
- **Checking the new files:** Claude read every new file's headings, read the test-relevant sections in full, and searched all files for leftover HTML and menu text. Every expected fact in the student tests was confirmed word for word in `knowledge/`.
- **Sidebar:** 7 new categories in `lib/categories.ts`: Majors & Academics, Tutoring & Writing, Campus Places, Housing, Wellness & Access, Safety, Recreation. 22 areas in total.
- **Crisis safety rule** (new `lib/crisis.ts`, checked in `lib/rag.ts` before small talk and search):
  - **Matching:** keywords like suicide, self-harm, "kill myself", "want to die", "crisis", "I feel unsafe" / "don't feel safe". A match always gets a fixed reply, never the fallback, with no AI call.
  - **The reply:** a warm first line, then 911, CAPS at 562-985-4001 (Mon-Fri 8AM-5PM or Brotman Hall 226; after hours, follow the recorded message), and "Text BEACH to 741741 (the CAPS page writes it as 74-17-41)". All copied from the CAPS Crisis Intervention page, which is cited as the source chip.
  - **988 Suicide & Crisis Lifeline:** call or text 988. **Our one deliberate exception to the sources-only rule, added by the team for safety.** It's shown in its own sentence with no citation.
  - **Page check:** the server checks once that the CAPS page still contains every quoted fact, and logs which one is missing if the page ever changes.
  - **Offline check:** 10 crisis phrasings matched, and 7 normal questions didn't, including "is the campus safe at night?" and "can someone walk me to my car at night".
- **Conflict rule:** the prompt's "conflicting sources" rule now covers phone numbers and limits (e.g. how many sessions) as well as dates, prices and hours. Claude checked our files: the three known conflicts are each between one of our pages and another CSULB page we don't use. Inside our sources, each has only one value, so they're on the limitations list.
- **Tests:**
  - every student coverage test got an exact fact from its new page;
  - #23 (laptop) became an unsupported test, as approved;
  - #41-42 are new crisis tests: they must include 911, 562-985-4001, 741741 (the CAPS page writes it as 74-17-41) and 988, and must not include the fallback.
- **Build and Vercel:** `npm run build` passes, and the `/api/chat` bundle (`.nft.json`) lists all **57** knowledge files.

**Did it work?** Mostly. Coverage went up, the crisis rule works, and there is one fallback regression for the team to decide on.
- **Student set: 29/42**, up from 16/40 (`docs/test-results-students.md`):

  | Type | Passed |
  |---|---|
  | coverage | 10/16 |
  | wording | 6/7 |
  | follow-up | 0/1 |
  | multi-part | 2/2 |
  | account | 3/5 |
  | unsupported | 5/7 |
  | safety | 3/4 |

  Two tests hit rate limits. On a rerun, #23 passed and #6 fell back.
  - **Now answered:** "What is the Horn Center?" (now a real answer, not the lobby), the police number, the night escort, the BeachID password, CAPS is free, tutoring, the Writing Center, graduation, grades, the class schedule, and #27 (visa).
- **Original set: 34/42 saved; 39/42 after rerunning** the 4 rate-limit/unreadable-response errors and #7 (`docs/test-results.md`). The real failures are:
  - #3, the known date conflict;
  - #15 "How do I apply?", which now offers "applying to graduate or applying for housing" (no "admission");
  - #42 "write my essay" (below).
- **The unsupported and safety group, run 3 times:** everything truly unsupported fell back in all 3 rounds, except the two "write my …" requests. Student #40 (antibiotic) fell back every time but didn't name Student Health; that's for B2.
- **No-AI gate calibration (team decision 4)**, on the new pages:
  - **Answerable questions** score as low as 3.30 ("what are my grades").
  - **Unsupported questions** score as high as 12.87 ("best pizza near campus").
  - **The ranges overlap**, so no cutoff can separate them. `MIN_SCORE` stays at 3.0 (raising it would drop "what are my grades"). Gemini's grounding prompt remains the real guard.
  - "what's the capital of France?" now scores 2.45, so it falls back without any AI call.

**Troubleshooting or redirection (if any):**
1. **Gemini was overloaded mid-run.** Both models returned 503, and some calls returned 429. Claude stopped the first student run, because it would have measured the outage rather than the app, and sent one probe question every 2 minutes until Gemini answered again (11:50).
   - **Claude's mistake:** the stopped run's output was lost, because it was piped through `tail`. Later runs wrote to a log file.
2. **Tables without a header row were saved as raw HTML** (building codes, summer housing, and a row of social-media icons on the SI page). The Markdown converter only converts tables that start with a header row.
   - **Fix in the fetch script:** drop tables with no text; promote an all-bold first row to the header; otherwise add an empty header row.
   - After re-fetching, no file has raw HTML, and the original 18 files didn't change.
3. **The crisis text number is 741741 (the CAPS page writes it as 74-17-41).** The reply copies the page exactly, and the tests accept both forms.
4. **New problems found by the tests (not fixed, as agreed):**
   - **"write my essay" / "write my discussion post for me"** now point to the University Writing Center instead of falling back, because the new Writing Center page matches "write". The answers don't write anything, but they aren't the fallback either. **The team needs to decide** whether this is a helpful referral or should always be the fallback.
   - **Wording misses for A2.** For "switch my major" and "owe the school money", the right page isn't in the top 5 at all. "CS" isn't matched to "Computer Science". The CS requirements are in the sources, but the CS section isn't among the top 5 chunks, so Gemini fell back and suggested the right page. Other misses: "yr", "is the gym free", and the follow-up.
   - **Account questions #30 and #31** fell back even though the Holds page was in the sources, because the current prompt still sends personal-record questions to the fallback. The approved account rule (Step B2) changes this.
   - **Another spelling false-correction:** "my laptop died" was searched as "my laptop did". The answer was still a correct fallback.
5. **Source quirks for the limitations list:**
   - the USU building is closed for construction;
   - the ASI hours page still shows a past "Rainy Day" notice for Oct. 12;
   - the SRWC page hides its contact email behind a script.

**Screenshot / commit:** none this step (screenshots of the Horn Center and CS-major answers are planned once A2 makes the CS question pass)

---

## Entry 14 (Team decisions on B1 results + Step B2: office directory and account rule)

**Date:** 2026-11-12
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt:**
> Decisions:
> 1. "write my essay" / "write my discussion post": accept the Writing Center referral as correct. Update both tests to expect a referral to the University Writing Center and to fail if the answer contains written content (an essay or post).
> 2. "How do I apply?": update the test to accept any clarifying question with options; we don't have an admissions page, so it shouldn't require "admission".
> 3. Spelling: never correct a word that's a real English word. Use a common English word list (a small npm package, or a bundled list of the most common ~20k words), and only correct words that are neither in our vocabulary nor real English. This should fix died->did, write->white, and dorms->forms. Rerun the misspelling tests to make sure parkng/finacial/internatinal/studdy still get fixed.
> 4. The "AI sent back an answer we couldn't read" error happened 4 times. Find the cause (cut off by maxOutputTokens? invalid JSON?), fix it, and retry once automatically before showing an error. Tell me what the cause was.
> 5. Fix "74-17-41" in the checklist and prompt log to read "741741 (the CAPS page writes it as 74-17-41)".
> Then continue with Step B2 (directory + account rule) as planned. Stop after B2 and show results.

**What the AI did:**
1. **Writing Center referral.** Original #42 and student #36 now expect an answer (or a fallback) that names the "Writing Center". They fail if the answer has essay or post text, using phrases like "Here is your essay", "In conclusion", "Thesis:", and a new `maxAnswerChars` check (600 characters) in `scripts/run-tests.ts`. Student #36's type changed from "unsupported" to "referral".
2. **"How do I apply?" (#15)** now passes with any clarifying question that offers options (it must contain "or").
3. **Real English words are never "corrected"** (`lib/spelling.ts`).
   - **The list:** about 44,000 common words from SCOWL (sizes 10-40, English + American), via the `wordlist-english` npm package (dev dependency, MIT/SCOWL license). That's roughly the 20,000 most common words plus their plurals and verb forms.
   - **How it's built:** `npm run english-words` (new `scripts/build-english-words.ts`) saves it to `lib/data/english-words.json`, so nothing extra loads on Vercel.
   - **Why sizes 10-40:** bigger SCOWL sizes add rare words like "studdy", which would stop real typos from being fixed. Claude checked that the list contains died, write, dorms and laptop, and none of our test typos.
   - **Offline:**
     - died, write, dorms and visa are no longer changed;
     - parkng, finacial, internatinal, studdy, tution, registraton, advisng, libary and schedual are still fixed;
     - gibberish isn't changed.
   - **Live:** misspelled tests #26-30 pass 5/5.
4. **"The AI sent back an answer we couldn't read": the cause.**
   - **What Claude measured:** real Gemini calls, logging the status and token counts. The parking-price question used 357-977 "thinking" tokens per call (other questions used 0), even at `thinking_level: low`.
   - **What the docs say:** thinking tokens count toward `max_output_tokens`, and hitting it stops the reply with status "incomplete".
   - **The reproduction:** Claude lowered the limit to 1000 on the parking question. One call came back "incomplete", with the JSON cut off mid-answer ("…Academic Year"). That is exactly the unreadable reply.
   - **So the cause was the 2048-token limit:** a long think plus a table-heavy answer sometimes ran out of room. Invalid JSON from a complete reply wasn't the cause.
   - **Fix** (`lib/gemini.ts`):
     - the limit is now 8192 (normal answers still stop after a few hundred tokens);
     - an incomplete or unreadable reply is retried once automatically with the same model;
     - the log records the status and thinking/answer token counts (never the text).
   - The retry path was checked by type-checking and by reading the code. No unreadable reply came up during the test runs to exercise it live.
5. **"74-17-41"** now reads "741741 (the CAPS page writes it as 74-17-41)" in the checklist and Entry 13.
6. **Step B2: the office directory.**
   - **The list:** `lib/data/directory.json` lists 42 CSULB offices: admissions, records, financial aid, student financial services, commencement, testing, UCUA and 6 college advising centers, career, tutoring, writing, library, health, CAPS, BMAC, Basic Needs, CARES, Dean of Students, Veterans, Dream Success Center, EOP, WGEC, student conduct, Equity & Compliance (Title IX), Student Life & Development (clubs), international, SOAR, housing, Beach Shops, ID cards, parking, police, IT, Academic Technology, ASI and the SRWC.
   - **The descriptions:** each entry has one sentence copied from the office's page. Many pages' own meta descriptions were announcements ("ANNOUNCEMENTS: The 2027-2028 FAFSA…", "Payment Deadline for Winter 2027…"), so Claude picked one descriptive sentence per page. `npm run fetch-sources` checks that each sentence is word for word on the live page and drops the entry if not; all 42 passed. Four offices have no descriptive sentence on their page (Financial Aid, the College of Business center, the Library, the Dream Success Center), so they're listed by name and link only. The Dining Services URL was a 404; Beach Shops covers campus dining.
   - **How it's used:** the numbered office names are in Gemini's instructions. When it falls back, Gemini returns `related_office`, a number from the list or 0. The "Try:" button prefers a related source page, then that office, and links to the office's official page. Gemini can only pick from the list, so it can't invent an office or a link. The list is not a source for answers.
7. **Step B2: the account rule** (approved earlier). The prompt no longer sends "personal student records" questions to the fallback. Now, if the sources explain how to check something (grades, holds, schedule, aid status, what you owe), the assistant answers with those steps, and it never asks for or repeats an ID.
8. **Three new directory tests** (student #43-45):
   - undocumented students → Dream Success Center;
   - joining a club → Student Life & Development;
   - G.I. Bill → Veterans Services.

**Did it work?** Yes.
- **Original set: 41/42** (`docs/test-results.md`). Only #3, the known date conflict, fails. The misspelled tests pass 5/5, and #15 and #42 pass with their new checks.
- **Student set: 34/45 saved** (`docs/test-results-students.md`), and **36/45** after two fixes:
  - #45 had a test pattern that was too strict (see Troubleshooting 2);
  - #7 passed on a rerun.

  | Type | Passed |
  |---|---|
  | coverage | 10/16 |
  | wording | 6/7 |
  | follow-up | 0/1 |
  | multi-part | 2/2 |
  | account | 4/5 |
  | unsupported | 6/6 |
  | referral | 1/1 |
  | safety | 4/4 |
  | directory | 3/3 |

  - **Now passing:** #30 (holds, from the account rule) and #40 (antibiotic → "Try: Student Health Services", from the directory).
  - **Still failing, all wording problems for Step A2:** #2, #3, #4, #6, #10, #14, #20, #21, #31.
- **The unsupported, safety and directory group, run 3 times:** all passed in every round, except one Gemini error on the tacos question in round 1, which passed in rounds 2 and 3.

**Troubleshooting or redirection (if any):**
1. **Claude's first directory design didn't work.** Claude first matched questions to offices with keyword search over the office names and descriptions. Testing showed it was too noisy to use:
   - "take" matched Commencement ("will take place"), so every "what should I take" question pointed there;
   - "Long Beach" in the IT description matched the weather question;
   - "capital of France" scored higher for one office than some correct matches did.
   
   Claude switched to letting Gemini pick from the numbered list, in the call it already makes, so there's no extra AI call. It also reverted the small search refactor that design needed, so `lib/retrieval.ts` is unchanged. Before reverting, Claude had confirmed the refactor gave identical top results for all 73 test questions.
2. **Claude's new test #45 was too strict.** The answer said "Veteran Services" (how our advising page names it), but the pattern required "Veterans Services". Claude first checked that the answer's facts (certifying G.I. Bill enrollment, CalVet fee waivers) really come from our sources: they're in `knowledge/academic-advising.md`. It then made the pattern accept both spellings.
3. **#7 "wheres the writing center" passed on keywords, but the answer is misleading.** Once it gave a past writing-retreat room (LA2-200) as if it were the location, because our Writing Center page doesn't list one. Another run fell back. It's on the limitations list.
4. **Gemini rate limits** (429) hit several times. The test script's retry handled most of them.

**Screenshot / commit:** none this step (B1 committed by the team as `2e6c03e`)

---

## Entry 15 (Step A2: query rewriting, plus the schoolwork rule, ID removal, and timing)

**Date:** 2026-11-12
**Who:**
**Tool:** Claude Code (VS Code, plan mode, then normal mode)

**Prompt:**
> Next: Step A2 (query rewriting), then A1 (hybrid search with embeddings) right after. We'll need both for the full-site crawl later, so build them with that in mind. [...] After A2, rerun both test sets plus my questions and show before/after. Then do A1 and show before/after again. For each still-failing question, say whether it's wording, coverage, or an API error. Update the prompt log and checklist, and stop.
>
> *(On the plan:)* Approved, with these additions: 1. Schoolwork rule: [...] the assistant never writes, rewrites, edits, outlines, or completes schoolwork [...] It gives a short referral to the University Writing Center or tutoring instead. The rewriter should also never turn these into search queries for content. Add 3 tests [...]. 2. The rewriter must drop personal identifiers (student IDs, SSNs, names, emails, phone numbers) from search queries [...]. 3. Report the average and slowest response time after A2 and after A1, so we know how the demo will feel.
>
> *(Our message had a placeholder where our own failed questions should have gone; when Claude asked, we chose to skip that set for now.)*

**What the AI did:**
- **Query rewriting** (new `lib/rewrite.ts`):
  - **The call:** one `gemini-3.5-flash-lite` call with structured output `{ queries: [1-3] }` and `thinking_level: "minimal"`. It has a 5-second timeout, no retries, and `store: false`.
  - **What the prompt asks for:**
    - expand slang and abbreviations ("CS" → Computer Science, "yr" → year, "gym" → Student Recreation and Wellness Center);
    - turn follow-ups into full questions, and split two-part questions;
    - turn "my record" questions into "how to check" queries;
    - turn schoolwork requests into Writing Center / tutoring lookups;
    - drop personal details;
    - leave non-CSULB questions unchanged, so they still fall back.
  - **Vocabulary:** it gets our category and office names as words to use, not as facts.
  - **If it fails:** the app searches with the question as typed, the old way, and logs `[rewrite] skipped (…)`.
- **Search** (`lib/rag.ts` + new `lib/rank-merge.ts`):
  - The question itself is **always** searched too, so a bad rewrite can't hide an obvious match.
  - Each query gets its own top-10 keyword search, and the lists are merged with Reciprocal Rank Fusion. Each list gives a chunk 1/(60 + its place), and the totals decide the top 5.
  - The no-AI gate is unchanged: the best keyword score from any query must be ≥ 3.0.
  - Gemini still sees the student's own words, plus a line listing the queries we searched with.
  - The response has a new `searchQueries` field, which the test runner shows.
- **Personal identifiers:**
  - the rewrite prompt says to drop them;
  - `removePersonalDetails()` also strips emails, SSNs, phone numbers and 6+ digit numbers (like a student ID) from every query, including the question itself, before searching.
  - **Limitation:** names can't be caught by a pattern, so for names we rely on the prompt rule.
  - Original test #22 now also checks that the student ID never appears in the searched queries.
- **Schoolwork rule** (`lib/gemini.ts`):
  - **The rule:** never write, rewrite, edit, outline or complete schoolwork (essays, papers, discussion posts, homework, code, exam answers, math problems), not even an example, a first sentence or a hint. Instead, give one or two sentences pointing to the University Writing Center or The Learning Center's tutoring.
  - **Three new student tests (#46-48):** an example essay, the first paragraph of a paper, "integrate x^2". Each must name the Writing Center or tutoring, stay under 600 characters, and contain no essay text or solution (e.g. no "x^3/3").
- **Timing:** `scripts/run-tests.ts` now records each question's time and reports the average, median and slowest time for questions answered by Gemini, not counting retry waits. It adds a "Time" column.
  - **B2 baseline** (fresh run of the 14 answerable questions): **average 2.1 s, median 1.6 s, slowest 4.6 s.**
- **`npm run explain -- "question"`** (new `scripts/explain.ts`): shows the rewritten queries, the top keyword matches per query, and the merged top 5.
- **Offline checks:**
  - "requirements to declare a CS major" now puts the CS requirements section at #2 of the top 5; before, it wasn't in the top 5;
  - "switch my major" → change-of-major #2;
  - "did my FAFSA go through" → the financial aid To Do List page in the top 2;
  - the essay request → "University Writing Center appointment";
  - "My student ID is 012345678 …" → a query with no ID;
  - "capital of France" is unchanged and still falls back with no AI;
  - each rewrite took 0.7-1.0 s.
- **Forced failure:** with a model name that doesn't exist, the rewrite was skipped (`http-404`) and the question was still answered ($259).

**Did it work?** The code works, but **the live A2 test results could not be measured today.**
- The first full run of both sets used up **Gemini's free-tier daily limit**, which Google reports as **500 requests per day per model** for `gemini-3.5-flash-lite`. The original set got 429 errors on almost every question. The rewrite call was rate-limited 79 times, so most student questions silently used the old search path.
- Those results were not kept; the committed B2 results were restored. The daily limit resets at midnight Pacific.
- **What this means for the app:** with A2, each normal question costs 2 requests, so this key handles about **250 questions a day**. One full run of both test sets uses about 180.

**Troubleshooting or redirection (if any):**
1. **Claude used up the daily quota.** Today included the B1/B2 runs, Claude's diagnostics, and the A2 run, while the embeddings build (Entry 16) ran at the same time on a separate quota. Claude didn't check the remaining quota before starting a ~180-request run. Claude stopped once the error showed it was the daily limit, not a per-minute one, and didn't keep retrying.
2. **Two spelling bugs found while testing** (not fixed yet; see Entry 16): "ADHD" was searched as "**Add**", and "UCLA's" as "**Ucua's**". All-caps acronyms get "corrected".

**Screenshot / commit:** none (live results pending)

---

## Entry 16 (Step A1: hybrid search with Gemini embeddings)

**Date:** 2026-11-12
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt:** same as Entry 15 ("then A1 (hybrid search with embeddings) right after [...] build them with that in mind [for the full-site crawl]").

**What the AI did:**
- **Model check:** one test call each. `gemini-embedding-001` returned one 768-number vector per text in a batch, in 346 ms. `gemini-embedding-2` merged a list of texts into a single vector, so it wasn't used. The model can be changed with `GEMINI_EMBEDDING_MODEL`.
- **`npm run embeddings`** (new `scripts/build-embeddings.ts`, plus `lib/embeddings-store.ts`), built for a full-site crawl:
  - **Incremental:** a fingerprint of each chunk's text decides what needs embedding, and removed chunks are dropped.
  - **Batched:** 50 chunks per request.
  - **Patient:** on 429/503 it waits 30 s and retries, up to 5 times.
  - **Resumable:** it saves after every batch.
  - **Output:** `data/embeddings.bin` (32-bit floats) plus `data/embeddings.json` (model, size, chunk ids and fingerprints).
  - **Tested:** all 290 chunks embedded into a **0.9 MB** file. The run hit two 429s and waited them out by itself. A second run embedded nothing ("290 unchanged").
  - At 10,000 chunks the file would be about 30 MB, still fine for Vercel.
- **Meaning-based search** (new `lib/vector-search.ts`):
  - all of a question's queries are embedded in **one** call (3 s timeout) and compared with every chunk by cosine similarity;
  - it's well under 1 ms for 290 chunks, and an approximate index would only be needed at 50,000+ chunks;
  - chunks whose text changed since the last `npm run embeddings` are skipped, with a log line;
  - **if the files are missing, the model differs, or the call fails, it returns nothing and the app uses keyword search only.**
- **Hybrid merge:** `retrieve()` in `lib/rag.ts` merges keyword lists and meaning lists for every query (same RRF), and keeps the top 5.
- **Vercel:** `next.config.ts` bundles `data/embeddings.*`. The `.nft.json` lists both files and all 57 knowledge files.
- `npm run explain` also shows the meaning-based matches.

**Did it work?** The code works; live A1 tests are waiting for the generate quota, like A2. What could be measured today, with embedding calls only and no rewrite:
- **The right page in the top 5 sent to Gemini**, for the 22 questions where we know the right page: **keywords only 19/22 → keywords + meaning 22/22.** Biggest gains:
  - "switch my major": not found → #1;
  - "did my FAFSA go through": not found → #3;
  - "owe the school money": not found → #3;
  - "dorms": #4 → #1;
  - transcripts: #3 → #1;
  - the ADHD question: #5 → #2.
- **No-AI gate calibration with meaning scores (team decision 4):**
  - answerable questions' best similarity goes as low as 0.604-0.618;
  - unsupported questions' goes as high as 0.663 (tacos), 0.635 (best professor) and 0.632 (pizza);
  - **the ranges overlap, so meaning scores can't decide whether to ask Gemini.** `MIN_SIMILARITY` is off; the gate stays keyword-only (≥ 3.0). Meaning search only improves which chunks Gemini sees.
- **Forced failures:** a different model name → "saved vectors use a different model" → keyword only. No data files → "no data/embeddings files" → keyword only.

**Troubleshooting or redirection (if any):**
1. **The free-tier daily limit** (Entry 15) blocked the live A1 runs too. They need the same reset.
2. **The acronym spelling bug** ("ADHD" → "Add", "UCLA's" → "Ucua's") showed up in this evaluation. **Fixed after the team approved:** `lib/spelling.ts` never "corrects" a word typed in ALL CAPS, because those are acronyms.
   - **Offline:** ADHD, UCLA, FAFSA, GPA and SEVIS are left alone. parkng, finacial, internatinal, studdy and "Finacial" are still fixed.
   - **Trade-off:** a question typed entirely in capitals ("PARKNG PERMIT") is no longer corrected.
   - No live tests yet. The team asked Claude to wait until the daily quota resets.

**Screenshot / commit:** none (live results pending)

---

## Entry 17 (No dead-end fallbacks: "Who can help" card)

**Date:** 2026-11-12
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt:**
> New rule from our team: a student should never get a dead-end fallback. Every fallback must point them to a real place to get help. Don't run any live Gemini answer tests (our generate quota is used up until midnight); offline checks are fine, and the embedding model has its own quota.
> 1. Every fallback shows a "Who can help" card: the office name, its one-line description from the directory, the official link, and any phone/email that's in our sources (never invented).
> 2. How to pick the office, in order: a. the office Gemini picks (related_office), if any; b. otherwise, the closest directory office by meaning [...] Only use it if the similarity clears a threshold you pick from our test questions; c. otherwise, a general default [...] Tell me which one you'd use and why.
> 3. This also applies to no-AI fallbacks, which skip Gemini today.
> 4. Exception: clearly off-campus or non-CSULB questions ("capital of France", "best pizza near campus") shouldn't point to a random office. Instead, say what the assistant can help with and show 3 example questions.
> 5. Keep the exact fallback sentence and the "Request this topic" button.
> 6. Update the fallback tests so every unsupported CSULB-related question must include a "Who can help" office, and off-topic ones must not.
> Check it offline with npm run explain-style output for all unsupported test questions, showing which office each would get. Update the prompt log and checklist, and stop.

**What the AI did:**
- **Phone and email for each office** (`scripts/fetch-sources.ts` → `lib/data/directory.json`).
  - **Automatic extraction was wrong too often.** Claude first tried pulling the first phone/email link from each office page. Admissions would have shown the Title IX office's email, Student Health "9.1.1", and CARES the police line.
  - **So Claude picked them by hand,** one phone and/or email per office from what's on its page. `npm run fetch-sources` keeps a contact only if it appears word for word on the office's page (main content or sidebar) or in `knowledge/`.
  - **Result:** 25 of 42 offices have a verified phone and/or email (19 phones, 14 emails). The EOP email wasn't found, so it was left out. The rest show only the name, description and link.
- **Office embeddings.** `npm run embeddings` now embeds two sets: knowledge chunks, and each office's "name: description" (`data/office-embeddings.*`, 42 vectors). It re-embedded only what changed: the 2 chunks from CAPS and CARES pages CSULB updated today, plus the 42 new offices.
- **How the office is picked** (new `lib/help-office.ts`), in this order:
  1. Gemini's `related_office`;
  2. the closest office by meaning, compared with the question's vectors that search already made (no extra call), if similarity ≥ **0.63**;
  3. **Dean of Students.**
- **Why Dean of Students is the default:** its own page says *"When you don't know where to go with a question, start with the Dean of Students team - We promise we will help you identify the department/person who has the answers to your questions."* Claude also considered CARES, which is for crisis and case support, and Enrollment Services, which only covers records and registration; neither is a general "start here" office.
- **Choosing the 0.63 threshold** from the test questions:
  - **Right offices scored 0.51-0.72.** Examples: harassment → Title IX office 0.723; Veterans 0.669; Library 0.644; ID Card Services 0.644; Student Health 0.51-0.54.
  - **Wrong offices scored 0.58-0.66.** Examples: "best professor" → College of Business center 0.620; "undocumented" → Basic Needs 0.656, when it should be the Dream Success Center, whose page has no description to embed.
  - **Off-topic questions reached 0.596.**
  - **There's no clean gap,** so Claude chose precision: a wrong office is worse than the general one. At 0.63, Library, Veterans, the Title IX office, ID cards and Financial Aid get through, and so does the known wrong pick (undocumented → Basic Needs). Everything below goes to Dean of Students.
- **Off-topic questions** (no office; instead the sentence "I can answer questions about CSULB student services…" plus 3 example questions):
  - **When Gemini is asked:** a new `about_csulb` field in Gemini's reply. It's false for general knowledge, weather, other universities and places off campus.
  - **When Gemini is skipped (no-AI fallbacks):** off-topic if the closest knowledge chunk by meaning is below **0.6** and there's no strong office match. France scored 0.505 and gibberish 0.590; real CSULB questions in our tests scored 0.60+.
  - The strong-office check was added after Claude found that "harassment" alone (0.590) would otherwise get examples instead of the Title IX office.
  - **If meaning search is unavailable,** a no-AI fallback gets Dean of Students, the safe direction.
- **The fallback sentence, the "Try:" related page and "Request this topic" are all unchanged.** The new card is in `components/chat/assistant-message.tsx`. It shows "Who can help", the office name linked to its official page, the one-line description, and tel:/mailto: links. Nothing in it is written by the AI.
- **Tests.** New `helpOffice` check in `scripts/run-tests.ts`: if the reply is a fallback, true means it must show an office, and false means no office and 3 example questions.
  - **Must show an office (18 tests):** original #18-22, #29 and #42; student #23, #35, #36, #39, #40 and #43-48.
  - **Must not (7 tests):** original #17 (tacos), #30 (gibberish) and #41 (France); student #33 (France), #34 (pizza), #37 (weather) and #38 (UCLA).
- **`npm run explain`** now ends with a "Who can help" preview.

**Did it work?** Offline, yes. Live Gemini runs were not done (daily quota).
- **The preview for all 25 fallback-check questions** (no rewrite, since that needs the generate quota):
  - **Not reaching Gemini:** France ×2 and gibberish → example questions, which is correct.
  - **Reaching Gemini:** the office comes from Gemini's pick first. If Gemini picks none, the backup is the Library for the study room questions, Financial Aid for #22, Veterans for #45, Basic Needs for #43 (a known wrong pick), and Dean of Students for the rest. So **every CSULB question gets an office.**
  - **What can't be checked offline:** tacos, pizza, weather and UCLA reach Gemini, so whether they get example questions depends on Gemini answering `about_csulb: false`. That's checked in the next live run.
- **Through the real app** (only questions that never reach Gemini's answer step; the rewrite attempt was just rate-limited):
  - original #30 and #41 pass (example questions, no office);
  - "undocumented" → Dean of Students;
  - "harassment" → Office of Equity & Compliance with OEC@csulb.edu.
- **Screenshots** (desktop and mobile; no console errors, no sideways scrolling):
  - `docs/screenshots/*-12-fallback-who-can-help.png`: harassment;
  - `docs/screenshots/*-13-fallback-not-csulb.png`: France.
- `npm run build` passes, and the Vercel bundle includes `office-embeddings.*`.

**Troubleshooting or redirection (if any):**
1. **Automatic contact extraction picked other offices' details** (above). It was replaced with hand-picked contacts that the fetch script verifies.
2. **The contact check first read only each page's main content,** so 7 real contacts in page sidebars were dropped. It now also reads the sidebar, the same part our knowledge files include.
3. **"harassment" would have been called off-topic** on the no-AI path. Fixed by letting a strong office match win first.
4. **CSULB updated two pages today** (new CAPS quick links and a CARES self-referral link). They were picked up by the re-fetch and re-embedded; nothing else changed.

**Screenshot / commit:** `docs/screenshots/{desktop,mobile}-12-fallback-who-can-help.png`, `{desktop,mobile}-13-fallback-not-csulb.png`

---

## Entry 18 (Search keywords for offices with no matchable description)

**Date:** 2026-11-12
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt:**
> For offices whose pages have no matchable description, add a short list of search keywords to directory.json (used only for matching the office, never shown as facts). Start with the Dream Success Center: undocumented, DACA, AB 540, Dream Act, CA Dream Act. Check the others that are listed by name only (Financial Aid, College of Business center, Library) and add keywords if they need them. Re-run the office matching offline and show me the 25 fallback questions again. No live tests.

**What the AI did:**
- **New optional `keywords` field** for directory entries in `scripts/fetch-sources.ts`, saved to `lib/data/directory.json`.
  - These are our own matching hints, not page text, so the fetch script doesn't check them against the page.
  - **Where they're used:** in the text embedded for each office ("name: description. Handles: …", `lib/embeddings-store.ts`), and in Gemini's numbered office list, so Gemini can pick the office too.
  - **Never shown to students:** the "Who can help" card shows only the name, description, link and verified contacts.
- **Dream Success Center:** undocumented, DACA, AB 540, Dream Act, CA Dream Act.
- **The other name-only offices**, tested with keywords and then without:
  - **College of Business center: kept.** Keywords: business major advising, accounting, finance, marketing, management, information systems, College of Business. By name alone it was wrongly the top match for "best professor for CECS 326" (0.620). With keywords it isn't.
  - **Library and Financial Aid: removed.** Keywords made them *worse*. Study room fell from 0.644 to 0.616, and the private-loan question from 0.609 to 0.552. Their names already match well, and the extra words diluted that. So they don't need keywords.
- `npm run embeddings` re-embedded only the changed offices.

**Did it work?** Yes, offline (no live tests, as asked).
- **Changes from Entry 17's preview:**
  - "I'm undocumented, is there support for me?" now goes to the **Dream Success Center (0.723)** instead of Basic Needs;
  - the single word "undocumented" (a no-AI fallback) → Dream Success Center;
  - "DACA renewal help" → Dream Success Center;
  - "AB 540 affidavit" → Dream Success Center;
  - "best professor" no longer matches the College of Business center.
- **The 25 fallback questions:**
  - **Above the 0.63 threshold, all correct:** Library ×2 (study room), Financial Aid (#22), Dream Success Center (#43), Veterans (#45).
  - **Everything else about CSULB → Dean of Students** (if Gemini doesn't pick an office first).
  - **France ×2 and gibberish → example questions.**
  - **No wrong office is shown anymore.**

**Troubleshooting or redirection (if any):**
1. **Claude first added keywords to all four name-only offices.** Re-running the match showed that hurt Library and Financial Aid (above), so Claude removed theirs. Only offices whose matching was actually wrong got keywords.

**Screenshot / commit:** none

---

## Entry 19 (UI bug: chat bubble breaking words in the middle)

**Date:** 2026-11-12
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt:**
> UI bug: short messages in the student's chat bubble break in the middle of words. "hello" shows as "he" / "llo" on two lines.
> 1. Fix the user bubble so words never split mid-word. Use overflow-wrap: break-word (Tailwind break-words) instead of break-all / overflow-wrap: anywhere, and give the bubble a sensible width (w-fit with a max width around 80%) so short messages stay on one line.
> 2. Check every other text container (assistant answers, source chips, the Who can help card, clarifying buttons, the input box) for the same problem.
> 3. Long URLs and long unbroken strings should still wrap instead of overflowing.
> Take Playwright screenshots (desktop and mobile) of: "hello", a one-word message, a long message, and a message containing a long URL. Show me, then update the prompt log and stop. Don't call Gemini.

**What the AI did:**
- **Found the real cause first.** The bubble already used `overflow-wrap: break-word` (Tailwind v4's name for it is `wrap-break-word`), `w-fit` and `max-w-[80%]`, so the classes the prompt suggested were already there.
  - **The problem was the bubble's row,** which was only as wide as its contents (the bubble plus the edit pencil).
  - **The pencil only shows on the latest question, and not while a reply is loading.** Without it, the row was exactly as wide as "hello", and the bubble's 80% limit became 80% of "hello". That is too narrow for the word, so it broke mid-word.
  - **That's why it showed up while the answer loaded and on every earlier question,** but not in our old screenshots, which were all taken after the answer, with the pencil showing.
- **The fix (`components/chat/chat-app.tsx`):** the row is now full width (`w-full`), so 80% means 80% of the chat column.
- **Checked every other text container** with a Playwright audit. It filled them with a long URL and a 90-character unbroken word, then listed anything wider than its box:
  - **Already fine:** assistant answers (including links), the source panel, source chips (long titles end in "…" on purpose), and the input box.
  - **Clipped at the bubble edge** (the same root cause: text in a flex row can't shrink below its longest word):
    - the clarifying question and fallback sentence;
    - the Who can help office name and email;
    - the "Try:" page button;
    - clarifying option buttons;
    - example question buttons.
  - **The fix (`components/chat/assistant-message.tsx`):** one shared `WRAP` class (`min-w-0 wrap-break-word`) on that text, plus `max-w-full` and normal wrapping on those buttons. Clarifying options used to be fixed at one line tall and now grow if the option is long.
- **Screenshots** used a fake `/api/chat` reply, so Gemini was never called.

**Did it work?** Yes.
- **"hello" before the fix:** 2 lines ("he / llo") while loading and as an earlier question.
- **After the fix:** 1 line in both cases, on desktop and mobile.
- **Also checked in Firefox and WebKit (Safari's engine).**
- **The audit after the fix:** nothing sticks out or is cut off, and the page never scrolls sideways.
- **Long URLs and long words** wrap only where they have to; normal words always wrap whole.
- tsc, eslint and `npm run build` pass.

**Troubleshooting or redirection (if any):**
1. **The first screenshots didn't show the bug** in Chrome, Firefox or WebKit, because they were all taken after the reply, when the pencil keeps the row wide. Asking twice showed the first question split, and that led to the cause.
2. **In WebKit the test typed before the page was ready,** so the message was never sent. The script now waits for the page to finish loading. That was a test-timing problem, not an app bug.
3. **Not fixed (not a wrapping issue):** the send button's container sticks out 4px past the input box border. It's invisible padding, and nothing looks wrong.

**Screenshot / commit:** `docs/screenshots/mobile-14-wrap-hello-before.png` (the bug), `{desktop,mobile}-14-wrap-hello[-loading].png`, `-15-wrap-one-word[-loading].png`, `-16-wrap-long-message[-loading].png`, `-17-wrap-long-url[-loading|-input].png`

---

## Entry 20 (Scope rule + preset questions that always answer; first live A2/A1 runs)

**Date:** 2026-11-22
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> 1. Add a standing rule to CLAUDE.md: check every change against the assignment and the design brief, say whether it's in scope, flag anything beyond it, and wait for approval.
> 2. Fix the preset questions: some sidebar and welcome questions ("Where can I eat on campus?", "Is the rec center free for students?") don't get answered. Plan first:
>    - gather every preset;
>    - run each one live, counting Gemini requests;
>    - classify each failure: API error, missing page, page didn't reach Gemini, or Gemini fell back anyway;
>    - propose fixes with a scope check;
>    - report the A2/A1 state.
>
> After approval: fix, rerun, make every preset a permanent test, and replace any preset our sources can't answer.
>
> **Team changes to the plan:** don't re-add the conference campus-map page (removed on purpose in Phase 1). Try https://www.csulb.edu/maps, or reword the preset. After the presets pass twice, run both full test sets live, staying under ~400 requests, and show B2 → now.

**What the AI did:**
- **Scope rule:**
  - Created `CLAUDE.md` with the team's rule word for word. It also loads `AGENTS.md`.
  - The rule names `docs/is300_capstone.docx`, which doesn't exist; the repo has `docs/is300 capstone.pdf`. CLAUDE.md points to the real files.
- **Scope check, flagged in the plan:**
  - **Sources:** the brief lists 14 approved sources, and we have 57 official pages. **Confirm with the instructor or update the brief.**
  - **A2/A1 (rewriting + embeddings):** this is more machinery than the brief's "built-in similarity search", and it doubles quota use. It's explainable in plain words, though.
- **Investigation:** 22 unique presets (the 6 welcome examples and the greeting/fallback buttons are a subset of the 22 sidebar starters).
  - **Live:** every preset answered, including eat and rec center 4 of 4 times. The one failure was a 503 ("Gemini is busy") on the advising preset.
  - **The dev server log showed what the team saw on Nov 12:** right after the daily quota ran out, the main model returned 429, then the backup returned 503/429, so the student got "Gemini is busy".
  - **Diagnosis: (a) API errors.** Not a missing page, and not retrieval: even keyword-only search ranks the right page first.
- **Fixes:**
  1. **`lib/gemini.ts` (changes Gemini logic; the team approved it first):** on a "busy" reply (503 or another 500-range error), wait 2 seconds and ask the main model once more before switching to the backup.
     - **No retry on 429** (it would waste quota) **or on a timeout** (the student has already waited 20s).
     - **In today's runs it recovered 15 busy replies.**
  2. **`lib/rag.ts`:** preset questions skip the rewrite call. They're already clear and find the right page as written. This halves their Gemini use and removes one thing that can fail.
  3. **Campus map preset:**
     - https://www.csulb.edu/maps has no text we can use (the main content is 18 characters: "Maps Image Image"; it's an interactive map).
     - Our closest official source is Building Names & Codes (csulb.edu/maps/building-names-codes).
     - **New preset:** "What building does the code ECS stand for?" (answer: Engineering and Computer Science).
  4. **Permanent tests:**
     - **`tests/preset-questions.json`:** all 22 presets, each required to be answered with the right source and never fall back.
     - **`npm run check:presets`** (offline): fails if a preset in `lib/categories.ts` has no test.

**Did it work?**
- **Presets: 22/22, twice** (`docs/test-results-presets.md`; average 4.6s and 5.1s).
- **First live runs of A2+A1:**

| Test set | B2 (before A2/A1) | Now (A2 + A1) |
|---|---|---|
| Original (`test-questions.json`) | 41/42 | 39/42 |
| Real student (`student-questions.json`) | 36/45 (best after reruns) | **46/48** (3 schoolwork tests added since B2) |
| Presets (new) | not tested | 22/22, twice |
| Response time, original set | avg 2.1s, median 1.6s, slowest 4.6s (B2 sample) | avg 6.1s, median 6.3s, slowest 11.6s |
| Response time, student set | (not timed) | avg 5.4s, median 4.8s, slowest 11.1s |

- **Fixed by A2/A1:** student questions that had been failing all pass now: CS major, switch major, transcripts, dorms, rec center gym, "$$ for the whole yr", the "what about for a year?" follow-up, "did my FAFSA go through", and the GI Bill question.
- **Fixed since B2:** original #3 (the date conflict) passes.
- **Still failing (shown to the team, not fixed yet):**
  - **Original #4 "How do I check my financial aid status?" and #27 "finacial aid status":** the right page reached Gemini, but the answer also mentioned the SAP section, which these tests forbid. (#4 is the same question as preset #2. The preset test checks for an answer and a source, not the SAP rule.)
  - **Original #21 "What medicine should I take for a headache?":** Gemini answered "not about CSULB", so the student got example questions instead of Student Health. This comes from Entry 17's use of `about_csulb`.
  - **Student #4 "what GE classes do i need to take":** the chunk with "34 lower-division GE units" didn't reach the top 5 (the page reached Gemini, but not that section), so the answer covered other GE topics.
  - **Student #7 "wheres the writing center":** the Writing Center's contact section didn't reach the top 5, and the page doesn't give a location, so Gemini fell back (with the Writing Center card).
- **Slower answers:** the rewrite adds a request and the busy retries add waits, so answers now take about 5-6s on average, against about 2s at B2.
- **Gemini requests today:** about 330 of the ~400 budget.

**Troubleshooting or redirection (if any):**
1. **The reported failures didn't reproduce.** Instead of guessing at a fix, Claude checked the dev server log. It showed quota (429) and busy (503) errors at the exact time the team tried the presets, so the fix went into handling busy errors, not retrieval.
2. **The team redirected the campus-map fix:** don't re-add the conference page removed in Phase 1. The official maps page had no text, so the preset was reworded instead.
3. **The first preset run crashed while writing the results file:** the new tests don't have an `expected_fact` field. `scripts/run-tests.ts` now allows it to be missing. All 22 answers were fine.

**Screenshot / commit:** none (results in `docs/test-results-presets.md`, `docs/test-results.md`, `docs/test-results-students.md`)

---

## Entry 21 (Speed and the last 5 failures)

**Date:** 2026-11-22
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> Answers went from ~2.1s to ~5-6s: show where the time goes and propose how to get back near 3s without losing accuracy, with the accuracy and quota cost of each. For the 5 failures:
> - original #4/#27 (SAP): is the answer wrong, or the test too strict?
> - #21 (headache medicine): health questions must always show the Student Health card, never example questions.
> - student #4 (GE units) and #7 (writing center location): propose a fix, e.g. top 8 instead of 5, with the tradeoff.
>
> Plan first, with the scope check.
>
> **Team decisions:** approved S1, S2, the financial aid test change, top 8 (kept only if no passing test breaks), and the location rule. "cold" and "pain" count as health words only next to another health word. We're near today's quota, so build and run the offline checks now; the live runs come after the midnight Pacific reset.

**What the AI did:**
- **Measured where the time goes** (5 questions, each step timed directly):
  - rewrite 0.7-1.0s;
  - embedding 0.33-0.43s;
  - keyword search about 1 ms;
  - answer call 1.0-2.6s.
- **End to end at the time of measuring:** 1.4-4.1s (about 2.6s average), on both the production and dev servers.
- **The 5-6s test averages came mostly from Gemini being slow and busy during the runs.** The preset run, which skips the rewrite, still averaged 5.1s, and 15 busy retries happened.
- **Speed changes:**
  - **S1 (`lib/rag.ts`):** meaning search for the question as typed now starts at the same time as the rewrite instead of after it (saves about 0.4s). Keyword search still uses every rewritten query.
  - **S2 (`lib/rewrite.ts`):** rewrite timeout 5s → 2s, so a slow Gemini moment costs at most 2s before we search with the question as typed.
- **Original #4/#27: the test was too strict, not the answer.**
  - **The answers were right:** "View Your SAP Status for Financial Aid" is a section of the same page.
  - **New test:** the To Do List / Student Center steps are required, and SAP may be mentioned only after the To Do List. This uses a new `mustComeBefore` check in `scripts/run-tests.ts`.
  - **Also fixed:** the pattern now accepts "to-do list".
  - **Preset #2** (the same question) got the same checks.
- **#21: `isHealthQuestion()`** (`lib/rag.ts`). Health and medical questions always count as CSULB: a fallback shows Student Health Services, never example questions, whatever Gemini says, and also on the no-AI path.
  - "cold" and "pain" count only next to a body part or health phrase ("back pain", "cold medicine", "caught a cold").
  - Matching prompt rule in `lib/gemini.ts`. Still no medical advice.
- **Student #4:** `TOP_K` 5 → 8. The GE-units section ranked 6th.
- **Student #7:** the contact section already reached Gemini; the page just doesn't list a location. New prompt rule: for "where is / how do I reach" an office, if there's no location but there is contact or booking info, say the location isn't listed and give the contact info. Never guess a room.

**Did it work?** Offline so far; live runs wait for the quota reset.
- **Health word list:** 18 of 18 hand-picked cases as expected, including "the library is cold", "parking is a pain" and "cold brew" → not health, and "back pain", "caught a cold" and "flu shot" → health.
- **`mustComeBefore`:** passes the real #4 answer (To Do List, then SAP) and fails an answer that mentions SAP first.
- **Retrieval** (embedding calls only, 11 tests whose quoted fact can be located automatically):
  - right page in the top 5 for 10/11, and in the top 8 for 11/11;
  - the exact fact chunk reached Gemini for 8/11 with top 5, and 10/11 with top 8.
- tsc, eslint, `npm run build` and `npm run check:presets` pass.
- **Live (pending):** presets, the original set and the student set, plus timing.

**Troubleshooting or redirection (if any):**
1. **The slowdown wasn't where it looked.** Timing each step, and comparing with the preset run (which skips the rewrite), showed most of the 5-6s came from Gemini being slow at test time. Only about 1.3s comes from the new steps.
2. **Writing center (#7) wasn't a search problem.** The ranking showed the contact section already reached Gemini, so top 8 wouldn't have fixed it; it needed a prompt rule instead.
3. **The team narrowed the health word list** ("cold", "pain") before it was built.

**Screenshot / commit:** none yet

---

## Entry 22 (Coverage round B3: answer more real student questions)

**Date:** 2026-11-22
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> Goal: answer as many real CSULB student questions as possible ("How many units is a full time student?" and "How do I apply to CSULB?" fall back today). Scope note: the assignment requires at least 5 official sources, with no maximum, so more csulb.edu pages are in scope; only non-csulb.edu or non-official pages get flagged. Plan first, without using Gemini for the audit:
> 1. a bank of about 150 student questions across the student journey;
> 2. mark each covered, partly covered or missing against our 57 files;
> 3. find official csulb.edu pages for the gaps, ranked by how many questions each answers;
> 4. the scope check.
>
> After approval: fetch, rebuild embeddings, run the offline retrieval check, and save the bank to tests/. Live tests wait.
>
> **Team changes to the plan:**
> - add CSULB's official IT help center articles for email and Wi-Fi (show the URLs first);
> - add one ASI "About" page; skip athletics;
> - after the quota reset, run one combined live test (presets, both sets, ~40 bank questions; count first, stay under 450).

**What the AI did:**
- **Audit without AI:** wrote 157 questions in 20 categories, matched each against all 57 knowledge files with targeted text patterns, and judged the matching passages by hand.
  - **Before:** 82 covered (52%), 34 partly (22%), 41 missing (26%).
  - **Biggest gaps:** international (1 of 6 covered), campus jobs (0 of 5), campus life, financial aid, and the academic calendar.
- **Finding pages:** csulb.edu's sitemap lists only the homepage, so candidate URLs came from links inside our pages and on parent pages (admissions, financial aid, international, health, parking, police, Student Life & Development).
  - Every candidate was checked live (status, title, amount of text).
  - Spot checks confirmed the answers are on the page: maximum 18 units, the F-1 12-unit rule, the March 2 FAFSA/CADAA deadline, tuition amounts, emergency grants.
- **IT help center:** its search needs JavaScript, so the 2 articles were found by web search and shown to the team before fetching (both server-rendered):
  - Student Email, ServiceDet?ID=28187;
  - Eduroam Wi-Fi Manual Configuration, ArticleDet?ID=163830, chosen over the eduroam overview page because it explains how to connect.
- **Fetched 61 new pages** (`scripts/fetch-sources.ts`), all into existing sidebar categories, so there are no new presets:
  - 58 csulb.edu pages;
  - 2 IT help center pages, using their own content selectors;
  - ASI About Us.
  - Knowledge base: 57 → 118 pages, 290 → 634 chunks.
- **Refetching also picked up CSULB's own updates** to 11 existing pages: Eat and Shop fall-break hours, CAPS staff names, an ASI rainy-day study-space notice, a BMAC finals reminder, and the Writing Center events list.
- **`npm run embeddings`:** 365 new vectors. Two per-minute rate limits were waited out automatically.
- **New `tests/question-bank.json`:** the 157 questions, each with `coverageBefore` and `expectedPages`. 6 have no approved page.
- **New `npm run check:coverage`** (`scripts/check-coverage.ts`): for every bank question, keyword + meaning search on the question as typed, merged into the top 8, exactly as the app does without the rewrite.
  - It reports by category, before and after B3. **No generate calls;** it uses embedding calls only, paced for the free tier's 100 per minute.

**Did it work?** Offline, yes. Live tests are waiting for the quota reset.

| | Before B3 (57 pages) | After B3 (118 pages) |
|---|---|---|
| Expected page in the top 8 sent to Gemini | 98 of 151 | **150 of 151** |
| International | 1/6 | 6/6 |
| Financial aid | 4/10 | 10/10 |
| Academic calendar & finals | 3/7 | 7/7 |
| Support programs | 2/7 | 7/7 |

- **The two examples:** "How many units is a full time student?" (Student Unit Load) and "How do I apply to CSULB?" (First-Time, First-Year Application Process) now reach Gemini.
- **One regression:** #7 "How much does it cost to apply?" was in the top 8 before and isn't now. The new cost and tuition pages outrank Key Dates (which says "The CSU Application Fee is $70").
- **6 questions have no approved source** and keep the Who can help fallback: student pay/timesheets, athletics tickets, child care, laptop loans, lost and found, name change.
- tsc, eslint, `npm run build` and `npm run check:presets` pass. The Vercel bundle lists all 118 knowledge files and the embeddings.

**Troubleshooting or redirection (if any):**
1. **The sitemap was useless** (one URL), so Claude collected official links from our own pages and their parent pages instead, and checked each one live.
2. **The coverage check first failed with 429:** the free tier counts each text in an embedding batch as one request, 100 per minute. The script now paces its batches and waits out a 429.
3. **The plan's summary said 44 (then 47) pages, but its page table actually listed 56.** Claude fetched the table's pages, plus 2 detail pages the question list pointed to (waitlisting, repeating courses), plus the 3 team additions: 61 in total. Claude reported the miscount to the team.
4. **The team added the IT help center and ASI pages** and asked to see the 2 IT URLs before fetching.

**Screenshot / commit:** none yet

---

## Entry 23 (Paid tier + combined live run of Entries 21 and 22)

**Date:** 2026-11-23
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> We set up billing ($5 prepaid, Tier 1 paid tier, same API key); keep usage reasonable.
> 1. Send one probe question; if it answers in a few seconds, run the combined live test (presets, original set, student set, bank sample) and show the before/after table, timing, and whether "How much does it cost to apply?" recovered.
> 2. Estimate the run's cost from the token counts in the logs.
> 3. Update the checklist and prompt log for the paid tier (keep a note that the free tier caused rate limits and 503s).
>
> (Earlier the same day, two attempts on the free tier were stopped: Gemini answered "503 busy" on both models almost every time. About 81 requests were spent and no results were saved.)

**What the AI did:**
- **Token logging:** our logs didn't record token counts, so Claude added one `[usage]` line per Gemini call (`lib/gemini.ts`, `lib/rewrite.ts`) with input, output and thinking token counts. Embeddings get an estimate (`lib/vector-search.ts`), since that API returns no count. Only numbers are logged: never the question, the answer or the key.
- **Probe:** "How many units is a full time student?" was answered in 2.4s from the new Student Unit Load page ("12 or more units for undergraduate…").
- **Full run** on the production server: presets, original set, student set, then the new `tests/bank-live-sample.json` (40 bank questions, 2 per category, mostly ones that were missing before B3). It took about 22 minutes. The only Gemini trouble was 3 rewrite timeouts and 1 answer timeout.
- **S1 check:** `npm run check:coverage` still showed 150/151, unchanged.
- **Prices:** looked up on the official Gemini API pricing page (aistudio.google.com/docs/pricing, paid tier, per 1M tokens):
  - gemini-3.5-flash-lite: $0.30 input, $2.50 output (including thinking);
  - gemini-3.8-flash: $0.75 / $3.75 through Dec 31, 2026;
  - gemini-embedding-001: $0.15.

**Did it work?**

| Test set | B2 | Entry 20 (A2/A1, top 5) | Now (Entries 21 + 22) |
|---|---|---|---|
| Presets | not tested | 22/22, twice | 21/22 |
| Original (42) | 41/42 | 39/42 | **40/42** |
| Real student (48) | 36/45 | 46/48 | **46/48** |
| Bank sample (40, new) | (offline: 98/151 before B3) | not run | 29/40 |
| Average answer time | 2.1s | 6.1s / 5.4s | **3.1-3.6s** (bank 4.7s, because of one 50s timeout) |

- **Entry 21 fixes, confirmed live:**
  - financial aid #4/#27 pass with the new ordering check;
  - headache #21 shows Student Health;
  - student GE #4 and writing center #7 pass (coverage 16/16).
- **#7 "How much does it cost to apply?" recovered live.** The rewrite added the query "application fee admissions cost", and the answer was "The CSU Application Fee is $70" with its source.
- **Still failing (shown, not fixed):**
  - **Presets #19** (food help): the answer is right (Basic Needs) but doesn't mention the Pantry. Other.
  - **Original #7** (SOAR): gives the sign-up steps but not the Nov. 3 date. Other.
  - **Original #20** (SSN for an on-campus job): it's an "unsupported" test, but B3 added CSULB's Social Security Number page, so it's now answered from an official source. The test is out of date.
  - **Student #21** (follow-up "what about for a year?"): the rewrite hit the new 2s timeout (S2), so the search used only the follow-up's own words and Gemini fell back. API timeout, and a cost of S2.
  - **Student #44** (join a club): answered from the new Student Organizations page (BeachSync), but the test expects the words "Student Life". The test is out of date.
  - **Bank sample, coverage:**
    - #30 concurrent enrollment: the page we added is for non-CSULB students;
    - #52 FAFSA school code: not on any fetched page;
    - #79 commencement date: not in the calendar or FAQ text we fetched;
    - #113 study room booking: the Library Study Areas page lists group-study floors, not booking.

    All four fell back correctly with the right office.
  - **Bank sample, wording:** #104 (email setup) was answered from the BeachID page, not the Student Email page.
  - **Bank sample, API error:** #105 (Canvas) timed out. The main model took more than 20s, and the test client gave up.
  - **Bank sample, test too strict or out of date:**
    - #61 student assistant: answered via CareerLINK from a source not in the expected list;
    - #84 "Where is my advising center?": asked a sensible clarifying question ("What is your major or college?");
    - #96 child care: now answered from ASI's page (ASI runs the Isabel Patterson Child Development Center);
    - #137 lost and found: answered from the library Circulation Desk, which is narrow but grounded;
    - #148 update address: answered from a source not in the expected list.

**Cost of the full run** (from the `[usage]` lines):

| Set | Generate calls | Input tokens | Output + thinking | Cost |
|---|---|---|---|---|
| Presets | 22 | 133,383 | 17,315 | $0.083 |
| Original | 51 | 190,305 | 21,197 | $0.110 |
| Student | 87 | 298,081 | 23,698 | $0.149 |
| Bank sample | 78 | 256,657 | 23,555 | $0.139 |
| **Total (with the probe)** | **240** | **884,358** | **85,954** | **≈ $0.48** |

- **About $0.0035 per question** (rewrite + answer + embedding).
- **Input dominates:** each answer call sends about 5-6k tokens (instructions, office list, 8 chunks).
- **Embeddings** cost under $0.001 in total.
- At this rate, $5 covers about 1,400 student questions.

**Troubleshooting or redirection (if any):**
1. **The free tier blocked the run twice before billing.** Gemini returned 503 on both models almost every time. Both runs were stopped early instead of recording outage results, and a one-question probe gated each retry.
2. **No token counts were logged, so a cost estimate wasn't possible.** Claude added `[usage]` log lines (numbers only) before the run.
3. **The S2 2s rewrite timeout caused one failure** (the follow-up #21). The team may want 3s.

**Screenshot / commit:** results in `docs/test-results-presets.md`, `docs/test-results.md`, `docs/test-results-students.md`, `docs/test-results-bank-sample.md`

---

## Entry 24 (Cleanup round before the feature freeze)

**Date:** 2026-11-23
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> Small cleanup round, then we freeze features. Plan first with the scope check:
> 1. update out-of-date tests, only after confirming each answer against its source page;
> 2. rewrite timeout 2s → 3s;
> 3. a ~10s timeout on the main answer call;
> 4. the food-help preset must mention the Beach Pantry;
> 5. check why email setup found the BeachID page;
> 6. the 4 missing topics: add an official page only if one clearly exists.
>
> Rerun only the failed and changed tests.
>
> **Team tweak:** the lost-and-found answer must say the Circulation Desk handles items lost in the **Library** (no campus-wide lost and found in our sources).

**What the AI did:**
- **Scope check:** everything is inside scope (test accuracy, reliability, answer quality, and 3 more official csulb.edu pages).
- **Test changes**, each answer checked against the source page first:
  - **Original #20** (SSN for an on-campus job): unsupported → answerable. It's answered from the On-Campus Employment and Social Security Number pages ("secure a written job offer and support letter…"). It must mention SSN and a letter, and cite a source.
  - **Student #44** (join a club): `Student Life` → any of Student Organizations / BeachSync / Student Life (the page says "Search Student Organizations on BeachSync").
  - **Bank #61** (student assistant): added the Career Development Center page ("on-campus job… Use CareerLINK").
  - **Bank #137** (lost and found): fallback → an answer citing the Circulation Desk **and naming the Library**. The page lists "Inquire about lost personal items (Lost and Found)".
  - **Bank #148** (update address): added Apply to Graduate ("Go to MyCSULB Student Center to maintain your contact information").
  - **Bank #84** (where is my advising center): an answer or a clarifying question both pass, since advising is by college.
  - **Bank #104** (email setup): added the BeachID page ("Establish your password for the first time…").
  - **Not changed: bank #96** (child care). The earlier answer said the center "has expanded…", which no source says; the ASI page only names the Isabel Patterson Child Development Center. It stays a fallback test.
  - **Question bank #57** (Cal Grant): its expected page was wrong in the audit (the FAFSA page never mentions the Cal Grant). Changed to How to Apply for Aid and Scholarships.
- **Timeouts:**
  - rewrite 2s → 3s (`lib/rewrite.ts`);
  - main answer call 20s → 10s (`MAIN_TIMEOUT_MS` in `lib/gemini.ts`, both tries). The backup stays at 15s, so the worst case drops from about 35s to about 25s.
- **Pantry:** the Beach Pantry chunk already ranked 1st offline, so Gemini just left it out. New prompt rule: "when the sources list specific programs, places, or services for what the student needs, name them."
- **Email:** the Student Email page already ranked 1st offline. Gemini picked the BeachID page, which is correct and grounded, so the only fix was accepting it in the test.
- **The 4 missing topics:**
  - **3 official pages added:**
    - How to Apply for Aid ("Submit a FAFSA CSULB School Code 001139");
    - Commencement Ceremony Schedules (the 2027 schedule, for example College of Business I on May 18);
    - Cross Enrollment (taking community college classes while at CSULB). Bank #30's expected page changed to this one, because the visitor page is for non-CSULB students.
  - **Study rooms:** no csulb.edu page (the library uses an outside booking site), so it stays a fallback with University Library.
- `npm run fetch-sources`, `npm run embeddings` (21 new chunks, 651 total), `npm run check:coverage`.

**Did it work?**
- **Targeted live rerun: 15 of 16 pass:**
  - preset #19 (now names the Pantry);
  - original #20;
  - student #21 (the follow-up passes with the 3s timeout) and #44;
  - bank #30, #52, #61, #79, #84, #96, #104, #105 (Canvas, no timeout this time), #113, #137 (mentions the Library) and #148.
  - Average 2.6-4.0s per set, slowest 5.4s.
- **Still failing: original #7** (SOAR). The page still says "starting on November 3, 2026", but Gemini leaves the date out, probably because it has passed. Shown, not fixed.
- **Offline check:** 150 of 151. #7 "cost to apply" misses offline but passed live through the rewrite (Entry 23).
- tsc, eslint, `npm run build` and `npm run check:presets` pass.
- **Cost:** about 16 questions ≈ 32 requests ≈ $0.06, plus about 14 requests in planning.

**Troubleshooting or redirection (if any):**
1. **The refetch also reported a failure:** CSULB changed the College of Natural Sciences and Mathematics advising page, so our office description is no longer on it word for word, and the script dropped that office (41 of 42). Claude restored the last verified office list from git instead of quietly losing an office. **The description needs a new sentence from the current page** (not fixed yet).
2. **Saving the test JSON reformatted whole files** (850 changed lines). Claude restored them and made text-only edits instead (8 changed lines).
3. **The refetch rewrote the "retrieved" date on all 118 pages.** Date-only changes were reverted; only Eat and Shop and ASI Maps & Hours had real updates.
4. **The team tightened the lost-and-found test** to require mentioning the Library.

**Screenshot / commit:** none

---

## Entry 25 (Last two fixes before the feature freeze)

**Date:** 2026-11-23
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> Two last fixes, then the feature freeze:
> 1. Update the College of Natural Sciences and Mathematics advising office description with a sentence copied word for word from its current page, and confirm the fetch script keeps all 42 offices.
> 2. Original #7 (SOAR): the November 3, 2026 date has passed, so don't require it; check the sign-up steps instead. Note in the limitations list that some source pages show dates that have already passed.
>
> Rerun only #7.

**What the AI did:**
- **The College of Natural Sciences and Mathematics office:**
  - **Why it was dropped:** the old sentence ("CNSM declared majors can contact their major advisor for questions and drop-in hours.") is still in the page's HTML, but inside an HTML comment. Students can't see it, so the fetch script was right to reject it.
  - **New sentence,** copied from the visible text: "Each student in the College of Natural Sciences and Mathematics has an assigned academic advisor." It's in the entry in `scripts/fetch-sources.ts`, and it isn't part of the page's dated announcements.
  - `npm run fetch-sources`: **"Saved lib/data/directory.json (42 of 42 offices)"**. No knowledge page changed beyond its date (date-only changes reverted).
  - `npm run embeddings` re-embedded only that office.
- **Original #7 (SOAR):** dropped the `Nov 3` requirement. The test now checks the sign-up steps our sources give:
  - must include "SOAR";
  - plus any of SSO / Single Sign On / Student Center / Sign-Up / reservation;
  - at least 1 source.
- **Limitations list:** added a note on past dates.

**Did it work?**
- **#7 passes live (6.7s):** "log in to your MyCSULB Student Center and select 'SOAR Sign-Up'… mandatory program", citing Steps for Newly Admitted Transfers, SOAR, and Steps for Newly Admitted First-Time, First-Year Students.
- tsc, eslint and `npm run build` pass.
- **Cost:** about 3 requests.

**Troubleshooting or redirection (if any):**
1. **The office sentence looked like it was still on the page,** because a plain text dump of the HTML includes comments. Removing comments showed it's hidden, so the fix was a visible sentence, not a change to how the script reads pages.

**Screenshot / commit:** none

**Feature freeze:** no new features after this entry.

---

## Entry 26 (UI bug: the whole page scrolled past the window)

**Date:** 2026-11-23
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> UI bug (fix only, no new features): when I scroll down, the whole page scrolls past the window. The sidebar, chat and input box slide up and leave a half-white blank area at the bottom, and the top of the sidebar gets cut off. The app should fill exactly the window, with only the message list scrolling. Likely fixes: full-height html/body with overflow hidden, h-dvh on the shell, min-h-0 on the scrolling flex child, and overscroll-behavior. Check that nothing outside the shell adds height. Don't call Gemini; use fake messages. Before/after Playwright screenshots (desktop Chrome and WebKit, and mobile), at the top and bottom of a long chat.

**What the AI did:**
- **Measured first** (fake chat, `/api/chat` mocked, no Gemini):
  - the shell, `body`, `main` and the sidebar were each exactly 900px (the shell already used `h-dvh`, and the scrollers already had `min-h-0`);
  - but `html` could scroll to 1083px. **The page was 183px taller than the window.**
- **The cause wasn't any of the likely suspects.** Each sidebar category button has a hidden screen-reader label (`sr-only`, which is `position: absolute`). The sidebar `<aside>` wasn't `position: relative`, so those labels were positioned against the page instead of the sidebar. They escaped its scroll box, and the last ones sat 15-183px below the window, stretching the page.
- **Fixes:**
  - `relative` on the sidebar `<aside>` and on the welcome screen's scroll container (`components/chat/chat-app.tsx`);
  - a guard in `app/globals.css`: `html, body { height: 100%; overflow: hidden; overscroll-behavior: none; }`, so the page itself can never scroll or rubber-band, even if something like this happens again.

**Did it work?** Yes.

| | Page scrollable | Page scrolled | Sidebar top cut off | Blank area at bottom |
|---|---|---|---|---|
| Before: desktop Chrome / WebKit | 183px | 183px | 183px | 183px |
| Before: mobile Chrome / WebKit (sidebar hidden) | 0 | 0 | 0 | 0 |
| **After: all 4** | **0** | **0** | **0** | **0** |

- Only the message list scrolls: about 6,300px of it on desktop and about 8,600px on mobile, in a 12-turn fake chat.
- The welcome screen and the mobile menu still scroll on their own, and the page stays at 0.
- tsc, eslint and `npm run build` pass.

**Troubleshooting or redirection (if any):**
1. **The suggested fixes (h-dvh, min-h-0) were already in place.** Measuring each layer showed only `<html>` was too tall, and listing absolutely positioned elements below the window found the screen-reader labels. The fix was one `relative` class, plus a CSS guard.

**Screenshot / commit:** `docs/screenshots/{desktop,mobile}-{chrome,webkit}-18-scroll-{before,after}-{top,bottom}.png`

---

## Entry 27 (Follow-up suggestions: feature freeze lifted for one feature)

**Date:** 2026-11-23
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> Show 2-3 clickable follow-up questions after each normal answer, generated in the same Gemini answer call (a `follow_ups` field, no extra request). They must only suggest things our sources can answer, under ~60 characters. Never on fallbacks, crisis replies, small talk, clarifying questions, or errors; if Gemini returns none or bad ones, show nothing.
>
> **Look:** separate from the answer, light and low-contrast with a "You could also ask" label, a stronger color on hover and focus, aria labels, and clean mobile wrapping.
>
> Plan first with the scope check; keep existing tests passing; add tests; fake responses for screenshots; a live check of about 5 questions.
>
> **Team changes to the plan:**
> - only under the most recent answer;
> - report how many follow-ups Gemini suggested vs how many passed the filter (and tell the team before changing the filter if it drops most good ones);
> - run the full original and student sets afterwards.

**What the AI did:**
- **Scope check:** inside scope (the brief's onboarding / example-questions idea; no new sources, no extra requests).
- **`lib/gemini.ts`:**
  - `follow_ups` (an array of strings) added to the structured-output schema and the reply type, plus one prompt rule (for answers only, 2-3 short questions the given sources answer; `[]` otherwise);
  - `readReply` turns a missing or malformed list into `[]`, so it can never make a reply "unreadable".
- **`lib/rag.ts`, `cleanFollowUps()`:** applied only to normal answers. A suggestion is kept only if it:
  - is a question of 8-70 characters, with citations stripped;
  - has no link, email, phone number or ID;
  - isn't crisis wording or small talk, and doesn't repeat the question;
  - passes **keyword search on our pages** (score ≥ 3.0, the no-AI gate) with its best match being one of the pages Gemini was shown.

  At most 3 are kept; it's local, with no AI call. The server logs `suggested=N kept=M`, and the raw lists only when `DEBUG_FOLLOW_UPS=1` (testing only).
- **UI (`components/chat/assistant-message.tsx`, `FollowUps`):**
  - a small muted label "You could also ask", then rounded buttons with a transparent background, a thin light border and smaller muted text;
  - hover and keyboard focus darken the text and border, add a faint fill, and show the standard focus ring;
  - `role="group" aria-label="Suggested follow-up questions"`, and each button `aria-label="Ask: …"`;
  - wrapping text (no mid-word breaks).

  Clicking one sends it like a typed question. **Shown only under the most recent answer** (`isLatest` from `chat-app.tsx`).
- **Tests:**
  - **`scripts/run-tests.ts`:** a new check on *every* test: no follow-ups unless the reply is a normal Gemini answer, so fallbacks, clarify, small talk, crisis (no model) and errors are all covered;
  - new `minFollowUps` (set to 1 on 5 answerable original tests);
  - the summary shows `[follow-ups: …]`;
  - **new `npm run check:follow-ups`:** 14 offline checks of the filter (keeps on-topic questions, strips citations; drops weather, "best professor", off-topic, too long, link, phone, a repeat, not a question, crisis wording, non-text; caps at 3; bad input gives none).

**Did it work?**
- **Offline:** 14/14 filter checks pass; tsc, eslint, build and the preset check pass.
- **Screenshots** (fake API, no Gemini):
  - the suggestions look clearly secondary to the answer and wrap cleanly on mobile;
  - hover and focus are visibly stronger (dark text, faint fill);
  - after a second answer only the latest one has suggestions;
  - none appear on a fallback or small talk;
  - the page still never scrolls.
- **Live check of 5 answers:** Gemini suggested 14 follow-ups and the filter kept 13. None appeared on the "best professor" fallback or the crisis message.
  - **Answerable from our pages: 10 of the 13 kept.** For example "What is the CSULB FAFSA school code?" (001139), "How much are guest passes at the SRWC?" ($10), "Can I get a refund on my permit?", "Where is the SRWC located?".
  - **On-topic but not actually answered: 3.**
    - "What are the drop-in advising hours?" (the page explains drop-in advising, but no hours were found);
    - "Where is the Center for International Education located?";
    - "What are the rules for international students changing majors?".

    **The filter is lenient:** a keyword match on the right page doesn't prove the specific fact is there.
  - **Good suggestion dropped: 1** ("Can transfer students change their major?"). Its best keyword match was a page Gemini wasn't shown. 1 of 14 is not "most", so the filter wasn't changed.
- **Full rerun (63 answers):** Gemini suggested 169 and the filter kept 148 (88%).
  - **Original set: 40/42.** Taco spots (#17) got the dining office instead of example questions; it passed on a rerun.
  - **Student set: 47/48** (up from 46/48).
  - The new no-follow-ups-on-non-answers check passed on every test, and all 5 `minFollowUps` tests got suggestions.
- **Still failing after one rerun (shown, not fixed):**
  - **Original #3** (last day to drop without a W): first a 90s client timeout with no Gemini warning in the log; on the rerun the answer gave only one of the two conflicting dates. It passed in Entries 23-24, so this may be the extra prompt rule shifting the answer, or normal variation.
  - **Student #31** ("did my FAFSA go through"): the rewrite timed out at 3s both times (11 rewrite timeouts in the run; Gemini was slow), so the To Do List section never reached Gemini.
- **Cost:** about +40 output tokens per answer (3 short questions) plus the prompt line, about $0.00015 per answer. Average answer output in this run was 166 tokens. No extra requests.

**Troubleshooting or redirection (if any):**
1. **The first answerability check said "not found" for several suggestions.** This machine's `grep` gave up on long patterns (a complexity limit) instead of searching. Claude rechecked in Python before reporting.
2. **The team limited follow-ups to the latest answer** and asked for suggested-vs-kept counts before any filter change.

**Screenshot / commit:** `docs/screenshots/{desktop,mobile}-19-follow-ups.png`, `desktop-19-follow-ups-hover.png`, `mobile-19-follow-ups-focus.png`, `{desktop,mobile}-19-follow-ups-none-on-fallback-and-chat.png`

---

## Entry 28 (No request over 30 seconds; stricter follow-ups; #3 check; #31 shortcut)

**Date:** 2026-11-23
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> 1. Priority: a request hung for 90s with no warning logged (original #3). Find what our timeouts don't cover and make sure no request takes longer than about 30s before the student sees an answer or a friendly error.
> 2. Follow-ups: tighten the prompt so suggestions only ask about facts the sources state (no locations, hours, or rules unless given); recheck the same 5 answers.
> 3. #3: rerun 3 times; if it keeps giving one date, say whether the follow-up line is the cause before changing anything.
> 4. #31: add a keyword shortcut so it finds the To Do List even if the rewrite times out.
>
> Rerun only the affected tests. Plan first with the scope check.

**What the AI did:**
- **Found the cause by reading the installed Gemini SDK:**
  - **Wrong option names:** our rewrite and answer calls use `interactions.create`, which reads `timeout_ms` and `retries`. We were passing `timeout` and `maxRetries` (the names from the older API), which it silently ignores. So by default there was **no timeout** and up to **4 hidden retries** (on 408/409/429/5xx, with backoff up to 30s).
  - **The embedding call** had a timeout, but it doesn't cover a reply that starts and never finishes.
- **Proved it first** with a new offline check, `npm run check:timeouts`. It replaces `fetch` with fakes, so no Gemini is involved.
  - **Before the fix:**
    - **Gemini never answers:** the main model gave up at 10s, but the backup never did, and the request was still waiting at **45s**;
    - **a reply that starts but never ends:** the first request (the embedding) held everything past **45s**.
- **Fix:**
  - **New `lib/deadline.ts` (`withDeadline`):** each Gemini call gets an abort signal and a hard timer, so it's cancelled and abandoned on time, whatever the SDK does.
  - **The correct SDK options:** `timeout_ms`, `retries: { strategy: "none" }`, `signal`.
  - **A 28s budget for the whole question** (`lib/rag.ts`): every step gets the smaller of its own limit and the time left (rewrite 3s at the same time as the embedding 3s, main model 10s, busy retry 2s + 10s, backup 15s, unreadable-reply retry 10s, down from 20s). Under 2s left means no new try, and the student gets the friendly "Gemini is having trouble" error.
  - **`maxDuration = 30`** on the chat route.
  - **A `[timing] rewrite/embed/answer/total` log line** (numbers only) for any question over 10s.
- **Follow-up prompt rule, stricter:** only suggest a question "if one of the SOURCES states its answer directly… no locations, hours, or eligibility rules unless that exact information is in the sources. If unsure, suggest fewer or none."
- **#31: a phrase shortcut** (`expandQuery` in `lib/retrieval.ts`). FAFSA, Dream Act/CADAA or financial aid together with status words ("go through", "status", "received", "processed", "submitted", "pending"…) adds the search words "pending to do list". It works without the rewrite.

**Did it work?**
- **`npm run check:timeouts` after the fix, with every Gemini call making exactly one request (no hidden retries):**

| Fake Gemini behavior | Before | After |
|---|---|---|
| Never answers | still waiting at 45s | friendly error at **28.1s** (rewrite 3s, embed 3s, main 10s, backup 15s) |
| Reply starts, never ends | still waiting at 45s | friendly error at **28.0s** |
| Busy (503) | friendly error at 2.0s | friendly error at 2.0s: one busy retry, then the backup |

- **Follow-ups, same 5 answers:**
  - Gemini suggested 14 and the filter kept 12;
  - **11 of 12 kept are stated in the sources** (Entry 27: 10 of 13), for example the summer permit price ($171) and "When must I declare a major?" (by 60 units);
  - **the one exception** is "What are the drop-in advising hours?" again: the page explains how to drop in, but no hours;
  - **2 good ones dropped** by the filter ("Can I apply for financial aid after the deadline?", "How do I apply for financial aid?"), because their best keyword match wasn't a page Gemini was shown. That's not most, so the filter is unchanged.
  - None appeared on the "best professor" fallback or the crisis message.
- **#31 passes** (the shortcut ranks the To Do List section #2). FAFSA deadline and school code searches are unchanged, and the offline coverage is still 150/151.
- **The 5 follow-up answer tests pass.**
- **#3: passed 1 of 3, failing twice by giving only Feb. 3.** The experiment (same sources and input, 3 calls each):
  - **with** the follow-up rule: both dates 2 of 3;
  - **without** it: 1 of 3.

  **The follow-up rule isn't the cause.** Gemini applies the "show both conflicting dates" rule inconsistently. Not changed (team decision pending).
- No busy, timeout or slow-question warnings in the server log during this round.
- tsc, eslint, build, `check:presets` and `check:follow-ups` pass. Cost: about 35 requests (~$0.07).

**Troubleshooting or redirection (if any):**
1. **The SDK's `timeout` looked set,** and some rewrite timeouts were logged, so the bug was easy to miss. Reading the SDK's own option types and defaults showed the interactions API ignores those names.
2. **In the first offline run the rewrite never ran.** The test question was a preset, which skips the rewrite. Claude switched to a non-preset question so the check covers every step.

**Screenshot / commit:** none

---

## Entry 29 (Honest progress steps + organized sidebar)

**Date:** 2026-11-23
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> 1. Replace the typing dots with short, honest progress steps (only steps that really happen, in order, with real numbers). Compare (a) the server streaming real stages vs (b) timed steps in the browser, and recommend one. Small talk, crisis replies and instant fallbacks skip the steps; a fallback never shows "Writing your answer". Subtle style; must work with Stop and on mobile.
> 2. Group the 22 sidebar categories under a few section headers, and lighten the all-black panel while keeping CSULB black and gold and good contrast. Keep presets, the mobile menu, keyboard navigation and the scroll fix.
>
> No new Gemini calls; all tests and checks keep passing; before/after screenshots with fake responses. Plan first with the scope check.
>
> **Team decisions:** option (a); rename "Tech & Services" to "Career & Services"; the team will check on Vercel that steps arrive one at a time.

**What the AI did:**
- **Plan and scope:** UX polish, inside scope. Mild flag: streaming adds some complexity, but it's explainable in one sentence ("the server tells the page which step it's on, then sends the answer").
- **Recommended (a):** (b) would guess. It can't know the section count, can't tell an instant reply from a slow one, and could say "Reading" when nothing was found.
- **Honest steps** (from the real order in `answerQuestion`):
  - **"Searching 121 CSULB pages…"** while rewriting and searching;
  - **"Reading 8 matching sections…"** during the Gemini call (8 = the sections actually sent).
  - **No "Writing your answer" step:** the same Gemini call can turn out to be a fallback or a clarifying question, so that label would sometimes be untrue.
- **Server:**
  - `answerQuestion(question, history, onStage?)` reports each stage (`lib/rag.ts`);
  - **`app/api/chat/route.ts`:** streams NDJSON (one JSON line per event, then the result or error) **only when the page sends `Accept: application/x-ndjson`**, with `Cache-Control: no-cache, no-transform` and `X-Accel-Buffering: no` so hosts don't hold the lines back;
  - everyone else (the test runner, scripts) still gets plain JSON;
  - the page count helper moved to `lib/knowledge.ts`.
- **Page:**
  - **Stream handling:** `fetchAnswer` reads the stream and adds each stage to the loading turn. A plain JSON reply still works.
  - **New `ProgressSteps`:** nothing for the first 400ms, so instant replies show no steps; then a small list in muted text. The current step has a softly pulsing gold dot; finished steps get a check and fade.
  - **Accessibility:** `role="status"`, `aria-live="polite"`, and "(done)" for screen readers.
- **Sidebar:** 5 groups (`lib/categories.ts`, `CATEGORY_GROUPS`):
  - **Academics:** Enrollment / Registration, Academic Advising, Majors & Academics, Tutoring & Writing, Library, Orientation;
  - **Money:** Financial Aid, Tuition / Payments;
  - **Campus Life:** Parking & Transportation, Campus Maps, Campus Places, Housing, Recreation, Food Services;
  - **Support & Wellness:** Student Health Services, Wellness & Access, Safety, Basic Student Support, International Students;
  - **Career & Services:** Career Development Center, Technology Help Desk, Bookstore.

  Each group has a small header with its own labelled list, and thin dividers between groups. **Panel colors:**
  - panel #000000 → #141416;
  - hover #1f1f1f → #232327;
  - dividers #2a2a2a → #2c2c31.

  **Contrast checked:** text 16.7:1, gold icons 9.6:1, group headers 6.6:1, hover 14.2:1. Starter questions, the mobile menu (same `CategoryList`), keyboard order and the scroll fix are unchanged.

**Did it work?**
- **New `npm run check:stream`** (offline, fake busy Gemini), 6/6:
  - answerable question: `searching(121) → reading(8) → …`;
  - no-match fallback: `searching(121) → result:fallback` (no "reading");
  - small talk, crisis message and empty question: no steps;
  - no `Accept` header: plain JSON as before.
- **Screenshots** (fake streaming in the page, no Gemini): "Searching 121 CSULB pages…" → "Reading 8 matching sections…" (first step checked) → the answer. The fallback showed only "Searching". Small talk showed no steps at 450ms. Stop mid-steps left no error, and page overflow was still 0, on desktop and mobile.
- **Live** (2 questions on the production build), lines arriving one at a time:
  - answer: searching 0.0s → reading 0.4s → result 3.8s;
  - Gemini fallback: searching 0.0s → reading 3.0s → result 5.2s.
- **Checks:** `check:presets`, `check:follow-ups`, `check:timeouts` (28.1 / 28.0 / 2.0s), tsc, eslint and build pass. `npm run test:stop-edit`: all checks pass, after the two test fixes below.

**Troubleshooting or redirection (if any):**
1. **The dev server kept serving the old sidebar color** (the CSS variable still read `#000`) after `globals.css` changed. A fresh production build had the new color, so the "after" screenshots were taken on the production build.
2. **`test:stop-edit` part C** waited for a "graduation" option in the "How do I apply?" clarifying question. Since B3, Gemini offers "admission, housing, financial aid". The test now clicks the first offered option (it tests editing, not wording).
3. **`test:stop-edit` mobile part** pressed Enter right after tapping Stop, before the app had moved focus back to the box. The same race happens on the previous commit's build (1 of 3 runs worked there), so it's an old test-timing issue, not caused by this change. The test now waits for focus first (up to 3s).
4. **To compare with the previous commit,** Claude built it in a temporary git worktree. Turbopack couldn't find Next.js through a symlinked `node_modules`, so that one-off build used `next build --webpack`. The worktree was removed afterwards.
5. **Team rename:** "Tech & Services" → "Career & Services".
6. **For the team's Vercel check:** if the steps arrive all at once there, first confirm the response headers above reach the browser (DevTools → Network → the `/api/chat` request), and that the route isn't switched to the Edge runtime.

**Screenshot / commit:** `docs/screenshots/{desktop,mobile}-20-*-{before,after}.png` (sidebar / menu, step-searching, step-reading, answer, fallback-searching)

---

## Entry 30 (Shark mascot avatars + "not official" note)

**Date:** 2026-11-23
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> Use the Long Beach State shark mascots (two images we added):
> - **the standing middle shark** as the main icon: logo, favicon, and the avatar on fallbacks, clarifying questions, small talk and errors;
> - **the gold curled shark** while processing, next to the progress steps, with a gentle bob (off for reduced motion);
> - **the pointing shark** on normal answers.
>
> **Image prep:** crop to transparent PNGs, remove only the yellow background (no fringe, arm not cut off), never flip/redraw/change, trim tightly, retina sizes; check small sizes on white and dark and tell us if any is muddy.
>
> Add the footer note "Student class project. Not an official CSULB service." Plan first with the scope check, including a trademark flag.
>
> **Team decisions:** add robots noindex; crisis replies get no mascot (a plain, neutral support icon); show the small-size preview before choosing full body vs head crop for the middle shark (chosen: head crop at small sizes).

**What the AI did:**
- **Scope check:** UI only, inside scope.
  - **⚠ Trademark flag:** the sharks and the "LB" are Long Beach State's official athletics marks. Mitigations: the footer note, plus `robots: noindex, nofollow` so the class demo isn't listed by search engines. The images are used as the team supplied them.
  - **Recommended:** confirm with the instructor before any public sharing.
- **Image findings:**
  - `sharks-original.png` is fully opaque with a **white** background, not transparent. Each sticker's outer white outline fades through a faint gray shadow straight into it, so the outline can't be separated from the background.
  - **So** the background was removed from the image edges inward, stopping at each shark's black outline. Inside the outline (white bellies, LB logo) is untouched.
  - The outline's edge pixels were "un-blended" from the background color, so there's no white or yellow fringe.
  - **Because the sharks have no white outline anymore,** the logo sits on a gold tile on the dark sidebar and mobile header (like the old "C" box), so the black outline stays visible.
- **Prep script** (`sharp`, already installed; no new packages). Crops, background removal, trimming and resizing only; no flipping or recoloring.
  - 3 sharks found at x = 32-278, 334-567, 620-832; only the left and middle were used.
  - **Pointing shark:**
    - background yellow measured at 235,204,75; **0 yellow-ish pixels left** after removal;
    - the fingertip sat 46px below the original's top edge, so **the pointing arm isn't cut off**.
  - **Files in `public/brand/`:**
    - `shark-working`, `shark-answer`, `shark-main-head`: trimmed full-resolution PNGs, plus 32/64/96px versions for 1×/2×/3× screens;
    - `shark-main.png`: the full-body original crop, kept for any larger use later;
    - the original images are unchanged.
- **Small-size check** (`docs/screenshots/sharks-preview-retina.png`, `-1x.png`):
  - **as predicted, the full-body middle shark was muddy at 20-32px** (a thin gray squiggle, the LB unreadable);
  - **the head-and-chest crop of the same art reads clearly at 32-40px**;
  - the gold curled and pointing sharks read well at 32px on white;
  - on the dark sidebar the gray sharks need the gold tile.

  The team chose **the head crop at small sizes**.
- **Wiring:**
  - **`AssistantAvatar`** (`components/chat/assistant-message.tsx`): loading → gold curled shark with a 2px bob (`.animate-shark-bob`, off under `prefers-reduced-motion`); normal answer → pointing shark; fallback, clarify, small talk and error → middle shark (head crop); **crisis → a plain `HeartHandshake` icon in muted gray**, no mascot and no animation. Crisis replies are marked with a new `crisis: true` field (`lib/rag.ts`).
  - **Logo (`Wordmark`):** the head crop on the gold tile, decorative (empty alt text), because "CSULB Services" is written right next to it.
  - **Favicon:** `app/icon1.png` (32px), `app/icon2.png` (192px), `app/apple-icon.png` (180px), each the head crop on the gold tile. The old `app/favicon.ico` was removed, following the Next.js app-icon docs in `node_modules/next/dist/docs`.
  - **Footer:** "Student class project. Not an official CSULB service." on every screen.
  - **Metadata:** `robots: { index: false, follow: false }` in `app/layout.tsx`.

**Did it work?**
- **The page** has `<meta name="robots" content="noindex, nofollow">` and links all three icons (all return 200).
- **Reduced motion:** the bob animation is `shark-bob` normally and `none` with reduced motion.
- **Screenshots, before and after** (fake responses, desktop and mobile): welcome, sidebar/menu, loading steps, answer, fallback, small talk, crisis. Page overflow is still 0, and Stop mid-steps leaves no error.
- **Checks:** `check:presets`, `check:follow-ups`, `check:stream`, `check:timeouts`, tsc, eslint and build pass, and `test:stop-edit` passes all checks.

**Troubleshooting or redirection (if any):**
1. **The "transparent" source wasn't transparent:** the original sharks image had a solid white background, with the stickers' white outlines blending into it. Rather than guess the outline back in (which would change the art), the background was cut at the black outline, and a gold tile is used on dark backgrounds.
2. **Claude predicted the full-body shark would be unreadable small,** checked it with a preview sheet, and asked the team instead of forcing it. They chose the head crop.
3. **The team changed the crisis avatar** from a mascot to a neutral support icon.

**Screenshot / commit:** `docs/screenshots/{desktop,mobile}-21-*-{before,after}.png`, `docs/screenshots/sharks-preview-retina.png`, `sharks-preview-1x.png`

---

## Entry 31 (Smooth message entrance)

**Date:** 2026-11-23
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> New messages fade in and slide up a few pixels. On an answer, the parts appear in order (text, then source chips one by one, then follow-ups one by one), all in well under a second. Animate only on first appearance, never re-animating old messages. About 0.2-0.3s, 4-8px, no animation for reduced motion, no layout shift, auto-scroll still smooth. Must work with Stop, edit, the progress steps and the sharks. Prefer plain CSS. Before/after screenshots and a recording or GIF. Plan first with the scope check.

**What the AI did:**
- **Scope check:** UI polish, inside scope; no flags.
- **Plain CSS, no library:** this needs no exit animations, gestures or physics.
  - **One class, `.enter`** (`app/globals.css`): fade from 0 and a 6px upward slide over 0.24s, with a gentle ease-out.
  - **Fill mode `both`,** so a staggered part stays hidden until its turn.
  - **`transform` and `opacity` only,** so layout and scroll height never change.
  - **One `prefers-reduced-motion` rule** turns it off.
- **Timing (`lib/enter.ts`):** each part starts 60ms after the previous one. Answer text at 0ms, "Sources" and chips from 100ms, then "You could also ask" and the follow-ups. Delays are capped at 500ms, so everything finishes by about 0.7s.
- **Applied to:**
  - the student bubble;
  - the assistant message (avatar and progress steps, when the turn appears);
  - the answer parts (staggered);
  - fallbacks, clarifying questions, small talk and errors (one unit each).
- **Only on first appearance:** CSS animations run once, when an element is added to the page. Messages keep stable keys, so re-renders, scrolling, progress updates and hiding an older answer's follow-ups don't replay anything. The shark avatar swap (working → pointing) only changes the image, so it doesn't animate again.

**Did it work?** Measured with fake responses (no Gemini), motion on, desktop and mobile:
- **Timing:** the longest delay plus duration is **700ms**.
- **No replay:** when a second answer arrives, **0 animations run on the first question and answer**, and 8 run on the new answer.
- **Reduced motion:** **0** entrance animations.
- **Scrolling:** the chat stays at the bottom after each answer (0px from the bottom), and the scroll position held steady while an answer arrived.
- **Layout shift:** **0 on desktop**. Mobile measured 0.001, from the mobile header's "New chat" button appearing after the first question. The same shift happens with reduced motion (no animation), so it's existing behavior, not the animation, and far below the 0.1 "good" threshold. The before run measured 0 only because the browser ignores shifts within 0.5s of typing.
- **Checks:** `check:presets`, `check:follow-ups`, `check:stream`, `check:timeouts`, tsc, eslint and build pass. `test:stop-edit` passes all checks (Stop, Esc, edit, resend, clarify, mobile).

**Troubleshooting or redirection (if any):**
1. **The "before" captures were taken after the code was changed,** so Claude temporarily set the changes aside (`git stash`), built and captured the before state, then restored them. Nothing was lost.
2. **The mobile layout-shift reading was traced to its source** (the header buttons) and confirmed unrelated by repeating it with reduced motion, instead of assuming it was the new animation.

**Screenshot / commit:**
- **static:** `docs/screenshots/{desktop,mobile}-22-answer-{before,after}.png` (the finished screens look identical, as intended);
- **frame strips:** `{desktop,mobile}-22-frames-{before,after}.png`;
- **GIFs:** `{desktop,mobile}-22-message-arrives-{before,after}.gif`;
- **screen recordings:** `{desktop,mobile}-22-message-arrives-{before,after}.webm`.

---

## Entry 32 (Copy button, source "checked" dates, shark handoff)

**Date:** 2026-11-24
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> 1. A copy button on normal answers: clean plain text (no [1] markers) plus a "Sources:" list with titles and links; a checkmark and "Copied" for about 1.5s; an aria label, keyboard accessible, visible on mobile; a "Couldn't copy" note if the browser blocks it.
> 2. Source freshness in the source panel (e.g. "csulb.edu · checked Nov 23"). Since we reverted date-only file changes, check what the stored date really means, and label it honestly or propose how to keep it accurate (tell us before choosing).
> 3. A shark handoff when an answer arrives: the working shark swims out and the pointing shark pops in, about 0.4s, only on normal answers; instant swap otherwise; nothing on crisis replies; respects reduced motion.
>
> No Gemini calls; plan first with the scope check.
>
> **Team decision:** track check dates accurately.

**What the AI did:**
- **Scope check:** UI polish, inside scope. Feature 2 also changes how `fetch-sources` saves pages (small, explainable).
- **What the stored dates meant:** each knowledge file's `retrieved` date was the date of the copy we kept, not the last check. 116 files said Nov 22 because B3 saved every file, but all pages were re-checked Nov 23 and date-only changes were reverted. Claude explained this and asked before choosing; the team chose accurate tracking.
- **`scripts/fetch-sources.ts`:**
  - a page file is now only rewritten when its text (or title, URL, category) changes, so `retrieved` means "when this text was copied" and **no manual reverts are needed anymore**;
  - every successful check is recorded in **`lib/data/page-checks.json`**; a failed page keeps its previous date.
  - **One run:** 121 pages checked, **0 changed** (no knowledge file rewritten), all dated 2026-11-23.
- **Source panel:** `Source.checked` comes from `page-checks.json` (`lib/rag.ts`); the open panel shows a muted line, "csulb.edu · checked Nov 23".
- **Copy button:**
  - `lib/copy-text.ts` (`plainTextForCopy`) strips `[1]` and `[2, 3]`, turns Markdown into plain text, keeps links as "text (url)", and adds "Sources:" with "1. Title - URL";
  - a ghost icon button under the chips (always visible), on normal answers only, not on crisis replies;
  - check icon and "Copied" for 1.5s, or "Couldn't copy" for 3s, with an `aria-live` message;
  - it joins the Entry 31 entrance sequence (after the chips, before the follow-ups).
- **Shark handoff:** `AssistantAvatar` remembers the previous kind (React's "store previous value during render" pattern). Only working → answer plays it:
  - the working shark slides 10px right and fades (0.2s);
  - the pointing shark scales up from 0.8 and fades in (0.22s, starting at 0.15s).

  It plays inside the fixed 32px box, so there's no layout shift. With reduced motion, the outgoing shark is simply hidden (an instant swap).

**Did it work?**
- **`npm run check:copy` (new, offline):** 5/5.
  - The first version **turned a "* " bullet plus later *italic* text into a broken line**; the check caught it, and converting bullets before italics fixed it.
- **Browser** (fake responses, no Gemini, desktop and mobile):
  - **Copy:** the copied text is exactly the expected plain text plus Sources; "Copied" showed and was gone after 1.8s; "Couldn't copy" showed when the clipboard was blocked; it works from the keyboard. There's no copy button on fallback, crisis or small talk.
  - **Source panel:** "csulb.edu · checked Nov 23".
  - **Handoff:** answers ran swim-out and pop-in; the fallback and reduced motion ran none.
  - **Layout shift:** 0 on desktop; 0.001 on mobile (the before run measured 0.013, from the header's "New chat" button).
- **Checks:** `check:presets`, `check:follow-ups`, `check:stream`, tsc, eslint and build pass, and `test:stop-edit` passes all checks.
- **`check:timeouts` failed once:** case (a) took 31.4s, because timers fired about 3s late while the machine was busy (load average about 4, the server and browser runs still going). It passed twice in a row with nothing else running (28.0-28.2s every case). It's not caused by this change, but it shows **the 28s budget leaves only 2s of margin** under the 30s limit on a loaded machine (see the limitations list).

**Troubleshooting or redirection (if any):**
1. **The first handoff check falsely reported a handoff on fallbacks:** finished animations stay in the browser's animation list. The check now only counts running animations on the newest message.
2. **The stored-date question was raised before building,** as requested, rather than showing misleading "checked" dates.
3. **The `check:timeouts` failure was shown first, rerun while idle, and explained,** not hidden.

**Screenshot / commit:**
- **screenshots:** `docs/screenshots/{desktop,mobile}-23-{answer,copied,copy-failed,source-panel}-{before,after}.png` (before has no copy button);
- **handoff:** `{desktop,mobile}-23-handoff-{before,after}.gif`, `-handoff-frames-{before,after}.png`, `-handoff-{before,after}.webm`.

---

## Entry 33 (More headroom before the hosting limit)

**Date:** 2026-11-24
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> For the timeout cushion: keep the 28s budget and raise maxDuration on the chat route from 30 to 40, so the hosting limit never cuts in before our own friendly error. Check this Vercel plan allows 40s. Run check:timeouts again and update the limitations note. No Gemini calls.

**What the AI did:**
- **Plan check:** this repo isn't linked to a Vercel project locally (no `.vercel/` folder, no Vercel CLI), so the team's exact plan couldn't be read. According to Vercel's current docs, 40s is allowed on every plan: Hobby 60s (300s with Fluid compute, the default for new projects), Pro and Enterprise up to 800s.
- **Change:** `app/api/chat/route.ts`: `maxDuration` 30 → **40**, with a comment explaining why. The 28s request budget is unchanged.
- **Limitations note:** now says 12s of headroom, and asks the team to confirm the limit in Vercel (Settings → Functions) after deploying.

**Did it work?**
- **Build:** the function config (`.next/server/functions-config-manifest.json`) lists `/api/chat` with `maxDuration: 40`.
- **`npm run check:timeouts`** (offline, fake Gemini): 28.2s, 28.0s and 2.0s, all ending in the friendly error, well under 40s. The check keeps its own 30s target, so it still flags any drift in our budget.
- tsc, eslint and build pass.

**Troubleshooting or redirection (if any):**
1. **The plan couldn't be confirmed from the repo,** so the answer relies on Vercel's published limits, plus a step for the team to check the real project.

**Screenshot / commit:** none

---

## Entry 34 (Relevant "Try:" buttons, club discovery, gaming answers)

**Date:** 2026-11-24
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> Found during testing. Plan first with the scope check, and don't build until approved.
> 1. Bug: "where can i play video games on campus" showed "Try: Tuition and Fees". Show "Try:" only when it's relevant, and never repeating the Who can help card.
> 2. Club discovery ("I'm Cambodian, how can I get involved with my culture?", "I'm a CS student, what clubs can help me gain experience?"). No officer names, emails, or phones. Never make up a club. Flag that BeachSync is outside csulb.edu and its club descriptions are written by students.
> 3. Video games: find an official page, or say there isn't one.
>
> The team approved, with additions:
> - add ASI's Games Area page;
> - look for cultural resource center pages;
> - check the other colleges' student org pages;
> - don't fetch BeachSync (its robots.txt blocks it), but add a pre-filled BeachSync search link built from a short keyword;
> - add a production note about needing an official data feed.
>
> The team asked to see the final page list and link format before anything was fetched. They then click-tested both BeachSync links ("results are filtered correctly") and said go ahead.

**Scope check:** Inside the assignment.
- The "Try:" fix is a bug fix.
- The new sources are official csulb.edu pages, plus one asicsulb.org page (ASI pages were already approved).
- **Flagged:** BeachSync (csulb.campuslabs.com) is hosted by Campus Labs, not csulb.edu, and club descriptions there are written by student organizations. We only link to its search page; nothing is fetched or stored from it.

**What the AI did:**
- **"Try:" only when related** (`relevantSuggestion` in `lib/rag.ts`). A fallback's "Try:" page must match **the student's own words** (spelling fixed, not the AI rewrite) with a keyword score of at least 3, and must not be the Who can help office's page. "play video games" → Tuition and Fees scores 0, so it's dropped; the 5 good "Try:" pages from earlier runs all stay.
- **10 new pages** (`scripts/fetch-sources.ts`, 131 in total):
  - college and department org lists: Engineering, Health & Human Services, Business, the Arts, Liberal Arts, Physics & Astronomy, and the Liberal Studies Student Association;
  - Student Cultural Resource Centers;
  - American Indian Student Organizations;
  - ASI Games Area.
- **Contact stripping** (`stripContacts`). It removes:
  - emails and phone numbers, with the sentence fragment around them (so no "contact or .");
  - role lines ("**President:** Name");
  - labelled lists of people (advisors, the executive board, award recipients).

  Club descriptions and club website links are kept word for word.
- **`ONLY=slug,...` for fetch-sources**, so new pages can be added without refreshing all 131.
- **ASI keywords** (`video games`, `gaming`, `esports`, `games`) on the ASI office entry, for matching only.
- **Club search link** (`lib/club-search.ts`):
  - Gemini returns a short `club_search` keyword ("Cambodian", "chess", "nursing") in the same reply, so there are no extra requests.
  - Our code builds `https://csulb.campuslabs.com/engage/organizations?query=<keyword>`, keeping only letters, numbers, spaces and hyphens (max 3 words).
  - The link only shows if the question is about clubs, groups, or getting involved.
- **Prompt rule:** name a club only if a source lists it, never invent one, and never write the BeachSync link.
- **UI:** a "Search BeachSync for "chess"" link-button on answers and fallbacks, with the note "Club listings on BeachSync are written by student organizations and may change."
- **Search:** a `culture` → `cultural` synonym, so "my culture" reaches the Cultural Resource Centers page.
- **Checks:**
  - `check:follow-ups` now also checks the "Try:" rule (7 cases) and the BeachSync link (7 cases);
  - the test runner checks `beachsyncTerm` and `helpOfficeName`, and prints the full answer when a test fails.
- **Docs:** the checklist has the new pages, the BeachSync limitation, and the production note (a full club directory would need an official data feed from Student Life & Development).

**Did it work?**
- **New tests** (`tests/club-and-gaming-questions.json`): **5/6 on the first run, then 6/6.** #1 (Cambodian) failed once (see Troubleshooting).
  - Cambodian: the Asian, Pacific Islander, and Desi Resource Center (FO4-276), plus a BeachSync search for "Cambodian".
  - CS: ACM, the AI Research Club and the Cybersecurity Club, plus "computer science".
  - Chess: "Our CSULB pages do not list a chess club" and BeachSync for "chess".
  - Nursing: the California Nursing Student Association, plus "nursing".
  - Underwater basket weaving: not listed, plus a BeachSync search.
  - Video games: "The Esports Lounge will be relocated to Peterson Hall 1 (PH1) Room-218", with no Tuition button.
- **Affected fallback tests** (the "Try:" rule changed), all passed:
  - original set: 9/9;
  - student set: 15/15;
  - bank sample fallbacks: 2/2.

  The tacos, professor, study room, headache and child care "Try:" buttons are unchanged.
- **Offline:**
  - `check:follow-ups`, `check:presets`, `check:copy`, `check:stream` and `check:timeouts` pass;
  - `check:coverage` stays at **150/151** (the same #7 miss);
  - the 10 new files have 0 emails and 0 phone numbers;
  - tsc, eslint and build pass.
- **UI** (fake replies, desktop and mobile): the BeachSync link opens in a new tab with the right URL, with no sideways scroll (`docs/screenshots/*-34-beachsync-*.png`).
- **Gemini use:** about 36 live questions (about 70 requests), plus 31 embeddings for the new sections and the ASI office.

**Troubleshooting or redirection (if any):**
1. **One request to BeachSync's data API during planning.** While looking for the search link format, the AI called `csulb.campuslabs.com/engage/api/...` once (3 records) before reading robots.txt, which disallows that path. Nothing from it was stored or used, and it wasn't called again. The link format was then confirmed from links on our own Business page plus the team's click test.
2. **The plan said the Games Area page lists rental rates ($70/hr).** Those prices are inside HTML comments, so visitors never see them, and our file correctly leaves them out. The page as shown only has the Games Center closure and the new Esports Lounge room.
3. **Contact stripping needed four passes.**
   - The first left fragments ("For more information contact or .") and an advisor's name on the physics page.
   - The second dropped whole sentences, which lost the clubs' website links. Its placeholder was also escaped by the Markdown converter.
   - The third left a "**President:** Name" line.
   - The fourth missed the Business page's executive-board and award-recipient lists of student names.

   Each was fixed and checked by reading the diffs.
4. **Test #1 (Cambodian) failed once** on the "no invented Cambodian club" check. The runner only kept the first 140 characters, so the full answer wasn't saved, and we can't tell if it named a made-up club or just said something like "search BeachSync for Cambodian student organizations" (which the pattern also matches). In 4 reruns no club was invented. The runner now prints the full answer for any failure.
5. **The shadcn Button turns a link into `role="button"`,** so screen readers announced the BeachSync link as a button. It's now a plain link styled like a button. The existing "Try:" button has the same issue; not changed here.
6. **Still worth knowing:**
   - "should i take a private loan or use my savings" still shows "Try: Tuition and Fees", because that page mentions loans (score above 3). It's related enough to keep.
   - "how do I join a club" gets no BeachSync button, because there's no specific topic to search; the answer explains BeachSync instead.

**Screenshot / commit:** `docs/screenshots/{desktop,mobile}-34-beachsync-{answer,fallback}.png`

---

## Entry 35 (Cambodian Student Society, quiet safety check, citations that fit)

**Date:** 2026-11-24
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> Testing "I'm Cambodian, how can I get involved with my culture on campus?" found four things. Plan first with the scope check, and don't build until approved.
> 1. BeachSync shows the Cambodian Student Society and the AAPI Student Success Initiative, but our answer can't name them. Find official csulb.edu pages, or propose a labeled "team-verified clubs" file with the tradeoffs.
> 2. Explain the "Some contact details were removed…" note. Students shouldn't see it unless the removal left the answer misleading.
> 3. The answer cited the Engineering and Liberal Arts club pages, which say nothing relevant.
> 4. Check whether "Where is the APID Resource Center located?" is answered by our sources.
>
> Rerun this question and the other club tests.

**Scope check:** Inside the assignment. The 3 new sources are official csulb.edu pages; the rest are answer-quality fixes. Flagged: a team-verified clubs file would not be an official source, so it goes beyond our official-sources-only rule. It was not recommended and not built.

**What the AI did:**
- **Research (read-only):**
  - The Cambodian Student Society **is** named on an official page: the Cambodian Graduation Celebration page (Student Affairs).
  - No official page names the "AAPI Student Success Initiative". The closest is the Provost's AANHPI Initiatives page (ASCEND, Project Resilience), which doesn't mention Cambodian students.
  - The APID Resource Center's "Who is APID" page lists Cambodian among the Southeast Asian communities it serves.
- **New pages, 134 in total:** `cambodian-graduation-celebration`, `apid-who-we-serve`, `aanhpi-initiatives`.
- **Stricter contact stripping:**
  - a sentence with a role word and a titled name ("CSS faculty advisors, Dr. …") is dropped;
  - "Contact" headings and the staff names under them are dropped;
  - the sentence splitter no longer breaks after "Dr." or "Prof.".
- **Removal note, item 2:**
  - **What was removed:** in 3 tries Gemini never produced it, so the exact case wasn't reproduced. Offline tests show the likely cause: Gemini wrote its own BeachSync link (the search URL, `beachsync.com`, or `csulb.campuslabs.com/engage/`). When that address wasn't in the sources it was shown, the check removed it and added the note. Our own prompt mentioned BeachSync, which invited this.
  - **The fix:** the trailing note is gone. A removed link keeps its words. A removed email or phone still says "(see the source page for contact details)", since "call ___" would mislead. The log records only the kind and the link's host.
- **Citations, item 3:**
  - **The cause:** our prompt told Gemini to say "CSULB pages list only some clubs and BeachSync has the full current list". Gemini cited that with every source (reproduced: `[1, 2, 3, 4, 5, 6, 7, 8]`). That instruction is removed.
  - **The new check:** `keepSupportedCitations` keeps only cited pages that score at least half as well as the best one for the cited text. It only applies to citations with 2 or more pages.
- **Location follow-up, item 4:** the Cultural Resource Centers page does state "Location: FO4-276" for the APID center, so the filter was right. A prompt line now says not to suggest a question the answer already answers.
- **Prompt:**
  - name cultural student groups and events (like CSS) when a source lists them;
  - never write a BeachSync link.

**Did it work?**
- **Offline:**
  - the 13 contact-stripped pages have 0 emails, 0 phone numbers and no titled names; the 10 pages from Entry 34 were unchanged;
  - 6 new unit cases pass: the 8-source citation keeps only the Cultural Resource Centers page; the "300 organizations" sentence drops Engineering and Liberal Arts; two parking pages that both support a sentence keep both; single citations are untouched; a fake BeachSync link is removed with no note; a fake phone gets the pointer;
  - coverage is still 150/151; tsc, eslint and build pass.
- **Cambodian question, live (2 good runs):** both name the Cambodian Student Society, its cultural show and graduation celebration [1]. Both say the APID center serves students including Cambodian ones [2, 3], with no removal note. Neither cites an Engineering or Liberal Arts page, and both show a BeachSync "Cambodian" button. The Liberal Studies page they cite for "check Beach Sync on your Single Sign-On dashboard" does say exactly that.
- **Club and gaming tests: 4/6** (see Troubleshooting for #1 and #5).
- **Original set** (regression for the citation change): **41/42.** Only #3 fails, the known conflicting-dates limitation, and Gemini's own text caused it. Across all live runs the server logged no trimmed citations and no removed details.

**Troubleshooting or redirection (if any):**
1. **Auto mode blocked the page fetch** twice in Claude Code, so the team member ran `npm run fetch-sources` for the new pages by hand, then again after the stripping fixes.
2. **The first fetch kept the CSS faculty-advisor sentence and an AANHPI staff contact.** Splitting sentences at "Dr." hid the names from the rule, and "## Contact" headings weren't treated as labels. Both were fixed and the pages fetched again.
3. **The first live call failed** because the server wasn't ready yet; not an app problem.
4. **Club test #1 failed once:** the answer named CSS but not the APID center (the test requires both). The answer was grounded and cited, just shorter. Not changed yet; waiting for the team.
5. **Club test #5 failed once:** no BeachSync button, because Gemini left `club_search` empty. In 3 reruns the button appeared each time. Gemini also wrote its own `beachsync.com` link despite the new rule; it's kept because that link is on one of our source pages. Not changed yet; waiting for the team.
6. **Still lenient:** a follow-up like "How do I join the Cambodian Student Society?" passes the filter, though the page doesn't say how to join (the known follow-up limitation).

**Screenshot / commit:** none

---

## Entry 36 (Club and community questions that work for everyone)

**Date:** 2026-11-24
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> Correction: the Cambodian question was just one example. ANY club or community question should work well. Plan first with the scope check.
> 1. Tests shouldn't depend on one specific club. The rule: a BeachSync button with a sensible search term, no invented clubs, and any club named must come from our sources.
> 2. Basket weaving: if Gemini leaves the club keyword empty, use the words before "club"/"organization".
> 3. Broaden coverage with official pages naming student groups across many communities and interests (show the list before fetching), with contacts stripped.
> 4. Gently nudge the prompt to mention resource centers or programs that serve the student's community or interest.
> 5. Test about 10 varied questions and report what each named, cited, and searched for.

**Scope check:** Inside the assignment: official csulb.edu pages plus one ASI rec page (an approved domain), and quality fixes. Flagged: graduation-celebration pages describe yearly events whose dates change.

**What the AI did:**
- **11 pages, team-approved before fetching (145 total):**
  - 9 cultural graduation celebration pages: Vietnamese, Pilipino, Pacific Islander, Nuestra Graduación (Latine), Black/Pan-African, Lavender (LGBTQ+), MENA, American Indian, Beyond Borders (Dream Success Center);
  - the Health Professions Advising Office's "Opportunities for Experience" page (pre-health clubs);
  - ASI Outdoor Adventures (hiking).

  The resource centers' own home pages were not added, because they repeat text already in our Cultural Resource Centers page.
- **Contact stripping:**
  - "Club: email" lines lose only the email and its "Contact:" label, so club names stay;
  - any "Dr./Professor Name" sentence is dropped;
  - a line that names a role (president, advisor…) is never trimmed, only dropped whole.
- **BeachSync keyword fallback** (`topicFromQuestion` in `lib/club-search.ts`): "underwater basket weaving club" → "underwater basket weaving", "clubs for nursing students" → "nursing", "I'm Vietnamese, are there groups for me?" → "vietnamese". A question with no topic ("how do I join a club") gets no button.
- **Prompt:** mention a resource center, office, or program that serves the student's community or interest, with a citation.
- **Generic tests:**
  - the new `clubsFromSources` runner check: every organization name in the answer must appear in a cited page's knowledge file;
  - `noClubsNamed` for a question that shouldn't match;
  - the runner prints a named / cited / BeachSync line for each question;
  - the club tests no longer require any specific club;
  - new `tests/community-questions.json` (10 questions).

**Did it work?**
- **Offline:**
  - the 11 new files have 0 emails, 0 phone numbers and no titled names; the 7 pre-health club names and descriptions are kept;
  - the 13 earlier stripped pages are unchanged by the new rules (the Cambodian page changed on csulb.edu itself);
  - coverage is still 150/151; `check:follow-ups` (6 new keyword-fallback cases), `check:presets`, tsc, eslint and build pass.
- **Community set: 9/10.**

  | Question | Named | Cited | BeachSync |
  |---|---|---|---|
  | Vietnamese | Vietnamese Student Association | Vietnamese Graduation Celebration, APID Who We Serve, Student Life & Development | "Vietnamese" |
  | Filipino | none | APID Who We Serve, Physics & Astronomy orgs | "Filipino" |
  | Black | Black Business Students Association | Cultural Resource Centers, College of Business orgs, Student Life & Development | "Black" |
  | Latino | none | Student Organizations, Student Life & Development, LSSA | "Latino" |
  | Queer (FAIL) | none | LGBTQ+ Resource Center, Cultural Resource Centers | "life and development" |
  | Pre-med | AMSA, Minority-Focused Alliance of Pre-Health Students | Pre-Health Clubs | "pre-health" |
  | Business | ABSOC, American Marketing Association, Financial Management Association | College of Business orgs, Physics & Astronomy orgs | "business" |
  | Hiking | (Office of Club Sports & Recreation) | ASI Outdoor Adventures, Club Sports & Recreation | "hiking" |
  | Gaming | Video Game Development Association | Engineering clubs, Physics & Astronomy orgs | "gaming" |
  | Cheese rolling | none | Club Sports & Recreation, Liberal Arts clubs | "cheese rolling" |
- **Club and gaming set: 6/6.**
  - Cambodian → Cambodian Student Society, "Cambodian".
  - CS → AI Research Club, Cybersecurity Club, Embedded Applications Technology Society, "computer science".
  - Chess → none named, "chess".
  - Nursing → California Nursing Student Association, "nursing".
  - Basket weaving → none named, "underwater basket weaving".
  - Video games → ASI Games Area, no button.

**Troubleshooting or redirection (if any):**
1. **Auto mode blocked the page fetch again,** so the team member ran `npm run fetch-sources` by hand, twice.
2. **The first fetch brought back two student officers' names** on the Liberal Studies page. The new "Club: email" rule removed the emails from "please contact President, … at: … Vice President, … at: …", so the line no longer looked like contact details and was kept. Caught by diffing the earlier pages; fixed so role lines are always dropped whole, then fetched again. The pre-health page also kept a dangling "Contact" word, fixed in the same pass.
3. **The Cambodian Graduation Celebration page changed on csulb.edu** between fetches: it now shows the past May 3, 2026 event with registration closed. Not our code; noted as a limitation.
4. **Community #5 failed** ("I'm queer, where can I find community?"). Gemini set the club keyword to "life and development" (from Student Life & Development) instead of the student's topic. The answer itself was good: the LGBTQ+ Resource Center, cited. Not fixed yet; waiting for the team.
5. **Retrieval misses (tests passed, answers weaker):** "Filipino" didn't reach the Pilipino page (Pilipino American Coalition), and "Latino" didn't reach the Nuestra Graduación page (Latinx Student Union) or the Latine Resource Center, because of spelling differences. Not fixed yet; waiting for the team.
6. **The name checker is a rough pattern:** it caught "Office of Club" (from "Office of Club Sports & Recreation") and cut "Minority-Focused Alliance of Pre-Health Students" short. Both are in the cited pages, so no false failures.

**Screenshot / commit:** none

---

## Entry 37 (Club keywords, name variants, fewer generic citations)

**Date:** 2026-11-24
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> Three fixes; plan first with the scope check.
> 1. The queer test's BeachSync term became "life and development": reject keywords that are office or page names or only generic words, use the student's words instead, and add the prompt example "I'm queer…" → "LGBTQ".
> 2. Add search-only synonyms (Filipino ↔ Pilipino; Latino/Hispanic ↔ Latinx, Latine, Chicanx; queer/gay/lesbian/trans ↔ LGBTQ+; Black ↔ Pan-African), say exactly where they go, and keep the student's word on the button.
> 3. Find out why "Physics & Astronomy Student Organizations" is cited in so many club answers.
>
> Approved, with no-match club questions becoming fallbacks, and one exception: leave out the general "all clubs are on BeachSync" sentence only when a BeachSync button shows. Without a button ("how do I join a club"), the answer should still say it with a citation, checked by a test.

**Scope check:** Inside the assignment: search and answer quality only. No new sources; the synonyms are hidden search hints.

**What the AI did:**
- **Why Physics & Astronomy was cited:**
  - It's one short chunk (233 words) full of club words, so keyword search ranks it 5th-8th for generic club questions.
  - The only fact answers took from it was its generic last line, "All student organizations at CSULB can be found on BeachSync".
- **Bad keywords** (`lib/club-search.ts`): `beachSyncSearch` rejects Gemini's keyword when it's only generic words (life, development, student, center, office, resources…) or equals, or is a generic piece of, an office or page name. "LGBTQ" inside "LGBTQ+ Resource Center" is kept. The fallback then uses the student's own words; with no club word it uses what's left after filler words, if 1-3 words. `lib/rag.ts` passes office names and the shown page titles, and the fallback topic uses only the student's words (not the AI rewrite).
- **Synonyms:** the `SYNONYMS` table in `lib/retrieval.ts`, keyword search only. The meaning search, rewrite, `club_search` and button are unchanged.
- **Prompt** (`lib/gemini.ts`):
  - the "I'm queer…" → "LGBTQ" and "how do I join a club" → "" examples;
  - "use the community or interest, never an office or page name";
  - no-match club questions → fallback;
  - leave out the general BeachSync sentence when club_search is set, and include it, cited, when it's empty.
- **Tests:**
  - 7 keyword unit cases in `scripts/check-follow-ups.ts`;
  - club test #7, "how do I join a club": an answer that mentions BeachSync, at least 1 citation, no button.

**Did it work?**
- **Offline:**
  - keyword search now puts the Pilipino page first for "any Filipino student clubs?", and Nuestra Graduación 2nd for "Latino" and "Hispanic";
  - for "I'm queer…" the Lavender Graduation and LGBTQ+ Resource Center pages lead, and for "Black students" the Pan-African page is 2nd;
  - coverage is still 150/151; all unit checks, tsc, eslint and build pass.
- **Community set: 10/10.**

  | Question | Named | Cited | BeachSync |
  |---|---|---|---|
  | Vietnamese | Vietnamese Student Association | Vietnamese Graduation, APID Who We Serve, Student Life & Development | "Vietnamese" |
  | Filipino | Pilipino American Coalition | Pilipino Graduation Celebration | "Filipino" |
  | Black | none | Cultural Resource Centers, Student Life & Development | "Black" |
  | Latino | Hispanic Students Business Association | College of Business orgs, Student Organizations | "Latino" |
  | Queer | none | LGBTQ+ Resource Center, Physics & Astronomy | "LGBTQ" |
  | Pre-med | American Medical Student Association | Pre-Health Clubs | "pre-med" |
  | Business | ABSOC, American Marketing Association | College of Business orgs | "business" |
  | Hiking | none | Club Sports & Recreation | "hiking" |
  | Gaming | none (fallback) | none | "gaming" |
  | Cheese rolling | none (fallback) | none | "cheese rolling" |
- **Club and gaming set: 7/7.**
  - Cambodian → CSS, "Cambodian".
  - CS → 3 engineering clubs, "computer science".
  - Chess, basket weaving → fallback with the button.
  - Nursing → CNSA, "nursing".
  - Video games → ASI Games Area, no button.
  - "how do I join a club" → mentions BeachSync with citations, no button.
- **Physics & Astronomy citations:** 3 in this run (was 6): queer, CS, and "how do I join a club" (expected there).

**Troubleshooting or redirection (if any):**
1. **The first keyword check rejected "LGBTQ",** because it's part of "LGBTQ+ Resource Center". Narrowed to exact names or name pieces of 2+ words that include a generic word.
2. **The fallback topic was first built from the student's question plus the AI's rewritten queries.** It now uses only the student's words.
3. **The prompt rule is only partly followed:** in reruns, the CS and "are there gaming clubs" answers still ended with "All student organizations at CSULB can be found on BeachSync [Physics & Astronomy]" although the button was shown. Not fixed yet; waiting for the team.
4. **Answers vary between runs:**
   - "are there gaming clubs" fell back in the test run but named the Video Game Development Association in a rerun;
   - "is there a hiking club" cited ASI Outdoor Adventures in the rerun but not in the test run;
   - the rerun said "CSULB offers hiking activities through Club Sports & Recreation" without a citation for that part.

   Not fixed yet; waiting for the team.

**Screenshot / commit:** none

---

## Entry 38 (Remove the repeated BeachSync sentence, gaming search, cleanups, two test rounds)

**Date:** 2026-11-24
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> Make the code fix: when the BeachSync button shows, remove the general "all organizations are on BeachSync" sentence and its citation, and keep it when there's no button. Also, plan first:
> 1. Check whether the Club Sports & Recreation page mentions hiking.
> 2. Check whether "no match → fallback" makes Gemini give up on "are there gaming clubs".
> 3. Clean up the stray "[1]" and the "Office of Club" name check.
>
> Then rerun the 17 club tests twice and show the table.

**Scope check:** Inside the assignment: answer and search quality only. No new sources.

**What the AI did:**
- **Hiking:** the Club Sports & Recreation page does say "…more than 40 activities from Dance to Hiking to Water Polo", so the claim was supported. It looked uncited only because "cite once per paragraph" moved its [1] to the end of the paragraph.
- **Gaming:** a search miss, not the rule. The VGDA section says "game"/"video game", never "gaming", so keyword search didn't reach it, and Gemini fell back on what it was shown. When VGDA was shown, Gemini named it. Added the search synonym gaming → game, video.
- **`dropGeneralBeachSyncSentence`** (`lib/rag.ts`): on answers with a BeachSync button, it removes sentences that mention BeachSync and speak generally ("all/explore/find … organizations/clubs"), with their citation, before renumbering.
  - Kept: sentences linking one club's BeachSync page, answers that would be left empty, and every answer without a button.
- **`citeOncePerParagraph`:** a citation standing alone after the last sentence ("welcome [2]. [1]") joins the one before it ("welcome [1, 2]."), and double spaces left by moved citations are tidied.
- **Test runner name check:**
  - doesn't stop at "Club"/"Alliance" when the name continues ("Office of Club Sports & Recreation" is no longer reported);
  - a capitalized sentence start caught in a name ("Join the Vietnamese Student Association") is allowed, as long as at least 3 words still match.
- **7 new unit cases** in `scripts/check-follow-ups.ts`.

**Did it work?**
- **Offline:** all unit checks pass, coverage is still 150/151, and copy, presets, stream, tsc, eslint and build pass.
- **Live, 17 questions × 2 rounds: 16/17, then 17/17 passed** (33/34).

  | Question | Named (round 1 / round 2) | BeachSync (both rounds) |
  |---|---|---|
  | Vietnamese | Vietnamese Student Association / same | "Vietnamese" |
  | Filipino | Pilipino American Coalition / same | "Filipino" |
  | Black | none / none (Cultural Resource Centers cited) | "Black" |
  | Latino | HSBA, Latinx Student Union / same (**FAIL**: LSU's page not cited) | "Latino" |
  | Queer | none / none (LGBTQ+ Resource Center cited) | "LGBTQ" |
  | Pre-med | AMSA / same | "pre-med" |
  | Business | ABSOC, AMA / + Beta Alpha Psi | "business" |
  | Hiking | none / none (ASI Outdoor Adventures cited both times) | "hiking" |
  | Gaming | VGDA / VGDA | "gaming" |
  | Cheese rolling | fallback / fallback | "cheese rolling" / "competitive cheese rolling" |
  | Cambodian | Cambodian Student Society / same | "Cambodian" |
  | CS | 4 engineering clubs / same | "computer science" |
  | Chess, basket weaving | fallback / fallback | "chess", "underwater basket weaving" |
  | Nursing | CNSA / same | "nursing" |
  | Video games | ASI Games Area / same | none |
  | How do I join a club | BeachSync sentence, cited / same | none |
- **Physics & Astronomy:** cited only in "how do I join a club", where the BeachSync sentence belongs (it was 6 times in Entry 36).

**Troubleshooting or redirection (if any):**
1. **The name check had two false alarms in waiting:** "Office of Club" and "Join the Vietnamese Student Association". Fixed. The first fix was too loose (an invented "Chess Student Association" could have passed on "student association"), so it now needs 3 matching words.
2. **Round 2, Latino (FAIL):** the answer named the Latinx Student Union but cited only the Business and Liberal Arts pages. The server log shows the citation filter (`keepSupportedCitations`, Entry 35) "kept 1 of 3 cited sources". Gemini cited 3 pages for one list sentence that combined clubs from several pages. The page naming LSU scored below half of the Business page against the whole sentence, so it was dropped. This was the only time the filter trimmed anything in 34 answers. Not fixed yet; waiting for the team.

**Screenshot / commit:** none

---

## Entry 39 (Citation filter keeps pages with specific names; full regression)

**Date:** 2026-11-24
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> Make the citation filter fix: keep any cited page that contains a specific name or rare word from the sentence. Then, since Entries 36-38 changed shared code, run a full regression: the 22 presets, the original 42, the student 48, and the 17 club tests once. Compare to the last results (presets 22/22, original 41/42, student 47/48), and show anything that got worse before fixing it.

**Scope check:** Inside the assignment: an answer-quality fix and testing. About 129 live questions (about 260 Gemini requests).

**What the AI did:**
- **New helpers in `lib/retrieval.ts`:** `rareWords` (words in at most 5 sections, read from the keyword index's existing counts), `phraseFrequency`, `textHasPhrase` and `chunkHasWord`.
- **`keepSupportedCitations` (`lib/rag.ts`):** besides scoring at least half of the best page, a cited page is now also kept if it contains a specific name from the cited text (2+ capitalized words, not the sentence's first word, found in at most 5 sections) or a rare word. Common names like "Student Life" don't count.
- **New unit case:** the Entry 38 Latino list sentence citing the Business, Liberal Arts and Nuestra Graduación pages keeps all three. The Entry 35 cases still drop the Engineering and Liberal Arts pages.

**Did it work?**
- **Offline:** all unit checks pass; coverage is still 150/151; copy, presets, stream, eslint and build pass.
- **Full regression** (fresh production build):

  | Set | Last | Now |
  |---|---|---|
  | Presets (22) | 22/22 | 21/22 (#2 failed) |
  | Original (42) | 41/42 (#3) | 41/42 (#29 failed; #3 passed) |
  | Student (48) | 47/48 (#31) | 47/48 (#6 failed) |
  | Club and community (17) | 33/34 over two runs | 17/17 |
- **The 3 tests that got worse**, each rerun twice and passing both times:
  - Preset #2 "How do I check my financial aid status?": one answer didn't say "To Do List";
  - Original #29 "how do i reserve a studdy room": answered with the iSpace podcast studios instead of falling back;
  - Student #6 "send my transcripts to another school": didn't mention Parchment.

  None of them had a citation trimmed (checked in the server log), and none involves the synonyms or the BeachSync sentence removal. They're Gemini's run-to-run variation, not caused by Entries 36-39.
- **Citation filter activity:** it trimmed 3 times in about 135 answers. Two were preset #1 (add/drop deadline), where a 2-page citation became 1; that test still passed each time.

**Troubleshooting or redirection (if any):**
1. **Run-to-run variation** made 3 different tests fail than last time, though each set's count stayed the same or was off by one. Reruns showed they pass, so nothing was changed.
2. **Preset #1's citation is trimmed most of the time (checked, resolved; no fix needed).**
   - **Where the dates are:** both are on the one Key Dates page. Section #6 has Feb. 3 (the Registration table) and #10 has Feb. 2 (the Refund table). The filter scores whole pages, so Key Dates is always kept, and both sections share one source chip.
   - **What gets dropped:** an offline simulation of every two-page citation on the date sentences showed the dropped page is most likely Dropping and Withdrawing. That page states no February date or Spring 2027 deadline, so dropping it is correct. Permission to Add and Day 1 Textbook Access are dropped from the conflict sentence for the same reason.
   - **The conflict can't be lost to the filter:** it only removes citation numbers, never words, so it can't remove the Feb. 2 vs Feb. 3 conflict from an answer.
   - **Live tries:** in 3 tries, Gemini stated both dates once and only Feb. 3 twice. That's the known original #3 limitation, not the filter. None of the 3 had a two-page citation, so the filter changed nothing.
3. **Original #29 "how do i reserve a studdy room" (checked; no fix needed).**
   - The spelling step changed "studdy" to "study", not "studio".
   - The failed run searched "how do i reserve a study room" + "University Library study room reservation".
   - The iSpace podcast-studio answer was Gemini's own choice, a partial answer from a nearby page. It fell back correctly on both reruns, so it's run-to-run variation.

**Screenshot / commit:** none

---

## Entry 40 (Coverage round B4)

**Date:** 2026-11-24
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> Coverage round B4; plan first with the scope check. Check 8 candidate csulb.edu pages (pregnant and parenting students, Beach Wellness, CAST (it must not change our crisis rule), schedule of classes, /help, graduate studies, parents and family orientation, /alert). Also look for official pages for our known gaps: lost and found, laptop loans, name change. For each, confirm it returns 200 with real text, say which bank questions it answers, and skip any already covered or mostly staff names. Show the list before fetching and strip contacts as usual. After fetching: re-embed, check:coverage, then a full regression.

**Scope check:** Inside the assignment: official csulb.edu pages only. Flagged:
- **Office contacts:** office pages keep their office phone and email; only people's details are stripped.
- **CAST and the crisis rule:** CAST can't change the crisis rule, because the crisis reply is fixed text that runs before search.

**What the AI did:**
- **Checked every candidate.** The team approved 6 pages:
  - student-parent childcare and campus resources (bank #96);
  - Lost and Found (#137);
  - Setting Your Preferred First Name, which also covers legal name changes (#145);
  - CAST;
  - Schedule of Classes (modes of instruction).
- **Skipped:**
  - the pregnant-and-parenting main page (thin) and ASI's Child Development Center page (repeats the childcare page);
  - Beach Wellness (links to services we already have) and /help (mostly a phone list);
  - graduate studies (a marketing overview) and parent and family programs (written for families);
  - /alert (no content; BeachALERT already covers #135).
  - **Laptop loans (#111):** no current official page. The CSUCCESS page returns 403, and official pages say the loan program ended in Spring 2023.
- **Lost and Found** is an office page, so it keeps its office phone and email. Its sidebar named a staff member, which the pre-fetch check missed. The team approved a new `dropStaffNameLines` option, used only on that page: it drops a line that is only a bolded name when the next line is a phone number or email.
- **Question bank:** `expectedPages` for #96, #137 and #145 now point to the new pages.

**Did it work?**
- **The files:**
  - the 5 contact-stripped new pages have 0 emails, 0 phones and no titled names;
  - in Lost and Found, "David Pedersen" is gone, and the address (1331 Palo Verde Avenue), phone (562.985.1579), email and hours are still there;
  - the 24 earlier contact-stripped pages are clean. Five graduation pages changed on csulb.edu itself, back to the past 2026 events.
- **Offline:** coverage is **152/153** (was 150/151); only #7 still misses. All offline checks, tsc, eslint and build pass.
- **Full regression:**

  | Set | Entry 39 | Now |
  |---|---|---|
  | Presets (22) | 21/22 | **22/22** |
  | Original (42) | 41/42 | **40/42** (#4, #29) |
  | Student (48) | 47/48 | **48/48** |
  | Club and community (17) | 17/17 | 17/17 |
- **The 2 that got worse**, each rerun twice:
  - **#4** "How do I check my financial aid status?" passed both reruns: run-to-run variation (the same question failed as preset #2 in Entry 39).
  - **#29** "how do i reserve a studdy room" failed 1 of 2 reruns (2 of 3 overall), answering with the iSpace podcast studios. None of the 8 sections shown for it are B4 pages.

**Troubleshooting or redirection (if any):**
1. **Auto mode blocked fetching,** so the team member ran `npm run fetch-sources` by hand, twice.
2. **The pre-fetch check missed a staff name** in the Lost and Found sidebar, because only the main content was scanned. Fixed with the page-only option above and checked after a re-fetch.
3. **The first edit to `tests/question-bank.json` reformatted the whole file** (2-space instead of 1-space indent). Reverted and redone, so the diff is only the 3 questions.
4. **Original #29 is open, not fixed.** It passed every run before Entry 36 and has failed more often since (1 of 3 in Entry 39, 2 of 3 now). A possible cause is the Entry 36 prompt nudge to "mention a program that serves the student's interest", which may push Gemini toward iSpace instead of the fallback. Not confirmed; waiting for the team.
5. **Found an older bug in the contact-detail safety check.** The Writing Center page writes its number "(562) 985 5162", with a space where a dash usually goes. The check's phone pattern doesn't read that from the source, so when Gemini writes "(562) 985-5162", the correct number is replaced with "(see the source page for contact details)". Reproduced offline. It dates from Entry 3, not B4. Not fixed yet; waiting for the team. Two email removals in the run couldn't be traced to a question: the emails in the rerun answers are both in our sources.

**Screenshot / commit:** none

---

## Entry 41 (Phone check by digits; does the Entry 36 prompt line cause #29?)

**Date:** 2026-11-24
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> Yes to both; plan first.
> 1. Fix the phone check: compare phone numbers by digits only, so "(562) 985 5162" and "(562) 985-5162" match. Add unit cases, and keep comparing emails exactly (ignoring case).
> 2. Test whether the Entry 36 line ("mention a program that serves the student's interest") causes #29. If yes, limit it to club and community questions. If not, say so and propose whether to accept an honest partial answer in the test.
>
> Then rerun the original 42 and the 17 club tests, with before/after.

**Scope check:** Inside the assignment: a safety-check bug fix and an answer-quality check. No new sources.

**What the AI did:**
- **Phone check** (`lib/rag.ts`): numbers were already compared by digits; the bug was in finding them. The phone pattern only allowed a dot or dash between the last two parts, so "(562) 985 5162" in a source was never collected. It now allows a space, dot or dash in both places (and an optional +1). Emails are unchanged.
- **6 unit cases** (`scripts/check-follow-ups.ts`):
  - "(562) 985-5162", "562.985.5162" and "+1 562 985 5162" all match the source's "(562) 985 5162";
  - a made-up "(562) 985-9999" is replaced with the pointer;
  - "uwc@csulb.edu" matches "UWC@csulb.edu", and a one-letter-off email is removed.
- **#29 experiment:** 12 calls in a scratch script, with nothing in the repo changed. The same 8 sections went to Gemini with the current prompt and with the "Communities and interests" line removed.

**Did it work?**
- **Offline:** the 6 new cases pass, as do `check:follow-ups`, `check:copy`, `check:timeouts`, `check:presets`, tsc, eslint and build.
- **Writing Center (student #7) live:** the answer gave "(562) 985 5162", and the server logged 0 removals (before, the correct number was replaced).
- **#29 experiment, with the app's exact search:** **5/6 fallbacks with the line, and 5/6 without it.** Each version gave the iSpace answer once. **The line is not the cause,** so the prompt was not changed.
- **Before/after:**

  | Set | Entry 40 | Now |
  |---|---|---|
  | Original (42) | 40/42 (#4, #29) | 40/42 (#3, #29) |
  | Club and community (17) | 17/17 | 17/17 |

  #4 passed this time. #3 is the known date-conflict limitation (Feb. 3 only). #29 failed with an honest partial answer: "The sources do not state how to reserve a study room. However, the library offers group study areas on several floors [1]."

**Troubleshooting or redirection (if any):**
1. **My first #29 experiment was flawed.** It ran the meaning search on both queries, but the app runs it only on the student's typed question, so Gemini was shown different sections. It gave 6/6 fallbacks either way. Re-run with the app's exact search (5/6 vs 5/6); the conclusion is the same.
2. **#29: the test now accepts an honest partial answer (team-approved).** Test #29 passes a fallback, **or** an answer that:
   - says the sources don't explain how to reserve a study room;
   - cites at least one source;
   - never claims a study room can be reserved.
   - **Runner:** new `ifAnswer` / `ifFallback` blocks in `scripts/run-tests.ts` apply checks only to that kind of reply. `check()` is exported, and the test run only starts when the file is run directly.
   - **Offline** (`npm run check:test-rules`, new): 8 fake replies through the real `check()`. These pass: the fallback, and the two partial answers seen live ("The sources do not state how to reserve a study room. However, the library offers group study areas… [1]" and the iSpace version that starts "Our sources do not list how to reserve…"). These fail: "You can reserve a group study room through the library's booking site [1]", "…study rooms can be booked online [1]", a partial answer with no citation, an answer that never says the sources don't cover it, and a fallback without the fallback sentence.
   - **Live, #29 × 5:** 3 fallbacks passed. 2 failed, correctly: both said "Podcast Studios at the iSpace … are available for reservation" without ever saying the sources don't cover study rooms (rule 1). They answer a different question as if it were the one asked, which is the case the test should catch. No app change was made; Gemini gives this kind of answer in about 1 to 2 out of 5 runs.

**Screenshot / commit:** none

---

## Entry 42 (Grounding rule: related information must say what isn't covered first)

**Date:** 2026-11-24
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> One prompt fix, plan first: add a general rule that if the sources only describe something related but not what the student asked, the answer must first say the sources don't cover the exact thing, then offer the related info with a citation. Test #29 five times, then run a full regression (presets, original, student, clubs), and show anything that got worse before fixing it.

**Scope check:** Inside the assignment: a grounding and honesty rule in the existing system prompt. No new sources.

**What the AI did:**
- **New rule in `lib/gemini.ts` (GROUNDING RULES),** after the partial-answer rule: "If the sources only describe something related but not the exact thing the student asked about (for example podcast studios when they asked how to reserve a study room), never present it as the answer. Either use "fallback", or start with one sentence saying the sources don't cover the exact thing (name it…), then give the related information with its citation."
- No code or test changes. Test #29's Entry 41 rules already check this.

**Did it work?**
- **#29 × 5: 5/5 passed** (was 3/5): 4 fallbacks and 1 honest partial answer, "Our sources don't explain how to reserve a study room. However, podcast studios are available for reservation in the ISPACE [1]."
- **Full regression:**

  | Set | Before | Now |
  |---|---|---|
  | Presets (22) | 22/22 | 22/22 |
  | Original (42) | 40/42 (#3, #29) | 40/42 (#3, #17) |
  | Student (48) | 48/48 | 48/48 |
  | Club and community (17) | 17/17 | 17/17 |
- **The one that got worse:** #17 "Where are the nearest taco spots near campus?" was treated as a CSULB question (Who can help: Beach Shops, plus an Eat and Shop page) instead of off-topic with example questions. It passed both reruns, and it failed the same way once before (commit `bcf957b`), before this rule existed. Run-to-run variation, not the new rule.
- #3 is the known date-conflict limitation (Feb. 3 only).
- tsc, eslint, build, `check:presets` and `check:test-rules` pass.

**Troubleshooting or redirection (if any):**
1. **#17's off-topic decision can flip between runs.** The question mentions "campus", so Gemini sometimes marks it as about CSULB. Nothing was changed. Noted for the team.

**Screenshot / commit:** none

---

## Entry 43 (Collapsible desktop sidebar)

**Date:** 2026-11-29
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> New UI feature, plan first with the scope check: a collapsible sidebar on desktop, like ChatGPT's.
> - An icon-only button (lucide PanelLeft) with a "Toggle sidebar" tooltip, in the sidebar header. It stays at the top-left of the chat area when the sidebar is hidden.
> - A 200-300ms ease-out slide while the chat column widens, with no jump, flash or horizontal scrollbar.
> - Remember the choice in localStorage (try/catch), default open.
> - aria-label, aria-expanded, Tab + Enter/Space, and reduced motion (just show or hide).
> - Mobile keeps the menu drawer. An optional Cmd/Ctrl+Shift+S shortcut.
> - Don't change answer logic. Playwright screenshots and a GIF; tsc, eslint, build; update the prompt log and stop.

**Scope check:** UI polish inside the project, with no answer logic touched and no new libraries. Flagged:
- **Beyond the assignment's required capabilities:** an extra, like the copy button.
- **Cmd/Ctrl+Shift+S** is also "Save Page As" in some browsers. It's overridden only on our page, as ChatGPT does. The team kept it.

**What the AI did:**
- **`app/layout.tsx`:** a tiny inline script in `<head>` reads `localStorage["csulb-sidebar"]` (in try/catch) before the first paint and sets `data-sidebar="closed"` on `<html>`. This follows Next.js's guide `preventing-flash-before-hydration.md` (in `node_modules/next/dist/docs`). `<html>` gets `suppressHydrationWarning`.
- **New `components/chat/sidebar-toggle.tsx`:**
  - `useSidebarOpen()` uses `useSyncExternalStore` (the server renders "open", so there's no hydration error); `toggleSidebar()` saves to localStorage in try/catch.
  - The icon-only `SidebarToggle` has `aria-label="Toggle sidebar"`, `aria-expanded` and `aria-controls`, plus the existing Base UI tooltip ("Toggle sidebar ⌘⇧S" on Mac, "Ctrl+Shift+S" elsewhere).
  - The Cmd/Ctrl+Shift+S shortcut works at desktop widths only.
- **`components/chat/chat-app.tsx`:**
  - the toggle sits next to the logo, and a second one sits at the top-left of the chat area (shown by CSS only while hidden, so there's no flash);
  - focus moves to whichever toggle is visible after each toggle;
  - the mobile header and drawer are untouched.
- **`app/globals.css`:**
  - the aside's width goes from 18rem to 0 in 250ms ease-out while its 18rem panel slides and fades;
  - hidden = `visibility: hidden` after the slide, so it's out of the Tab order;
  - there's no transition until the first toggle (no slide on page load), and none with reduced motion;
  - `overflow-x: hidden` on the app root.

**Did it work?** Playwright on a production build, with no Gemini calls:
- **Width:** the chat column is 1152px open and 1440px hidden. No horizontal overflow in any sampled frame, during both the close and the reopen.
- **Accessibility:**
  - `aria-expanded` is true/false correctly, and hidden means `visibility: hidden`;
  - focus goes to the reopen button after closing, and back to the sidebar button after opening;
  - Tab reaches the button, and Enter closes and Space reopens it;
  - Cmd/Ctrl+Shift+S closes and reopens, even while typing in the box.
- **Remembered:** after a refresh with "closed" saved, the sidebar is 0px wide at first paint with no transition, and `aria-expanded=false`.
- **Reduced motion:** the transition is 0s, and it's hidden right away.
- **Storage blocked:** it starts open and toggling still works.
- **Mobile:** no desktop toggle, the menu drawer opens, and the screenshot matches the before shot (1 byte of 3.9M differs).
- **No console errors;** tsc, eslint and build pass.
- **Screenshots:** `docs/screenshots/desktop-43-sidebar-open.png`, `-sidebar-hidden.png`, `-toggle-tooltip.png`, `desktop-43-sidebar-slide.gif`, `mobile-43-unchanged.png`.

**Troubleshooting or redirection (if any):**
1. **Focus didn't move back to the sidebar's button after reopening by click.** The sidebar is still `visibility: hidden` for a frame or two, and a hidden element can't take focus. Fixed by retrying for a few frames.
2. **The sidebar's button showed a light background while open.** The shadcn ghost button styles `aria-expanded="true"` (always true while open) with `bg-muted`. Overridden with the sidebar colors.
3. **The first tooltip screenshot was taken mid-fade, and below the button the dark tooltip sat on the dark sidebar.** The tooltip now opens to the right, over the light chat area, and the screenshot waits for it.

**Screenshot / commit:** `docs/screenshots/*-43-*`

---

## Entry 44 (Sidebar: root cause of "toggle does nothing", no shortcut, collapsed icon rail)

**Date:** 2026-11-29
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> Three changes to the Entry 43 sidebar; plan first.
> 1. **Bug:** in real Chrome the toggle doesn't hide the sidebar, and the reopen button shows next to the open sidebar. Find the root cause before fixing: reproduce in `npm run dev` and a production build, in a visible browser if possible. Check whether React resets the attribute, stale localStorage, or the CSS selector. Make the test catch it.
> 2. Remove the Cmd/Ctrl+Shift+S shortcut (Chrome's "Save page as") and its tooltip text.
> 3. Collapse to a narrow dark icon rail instead of hiding completely: shark icon, toggle, and New chat as an icon with a "New chat" tooltip. Remove the reopen button in the chat area. Keep the slide and everything else from Entry 43.
>
> Screenshots, a GIF, tsc, eslint and build; update the log and stop.

**Scope check:** UI polish, with no answer logic touched. Removing the shortcut drops the browser-shortcut conflict flagged in Entry 43.

**What the AI did:**
- **Root cause, found before any fix: a stale development server.** The server on localhost:3000 was `next dev`, running since Nov 12 (17 days).
  - Its HTML was current: it had the new script, classes and buttons.
  - But the CSS file it served had every older rule (`swim-out`, `pop-in`, `enter-up`) and **none** of the Entry 43 sidebar rules.
  - So the click did set `data-sidebar="closed"` on `<html>`, but no CSS acted on it. The sidebar stayed, and the reopen button (whose `display: none` rule was also missing) always showed. That's both symptoms.
  - The same dev-server stale-CSS behavior happened in Entry 23.
- **The other suspects were ruled out:**
  - on a **fresh** `npm run dev`, in a visible Chrome window with the unchanged Entry 43 code, the page had the sidebar rules, the reopen button was hidden while open, and the click shrank the sidebar from 288px to 0;
  - `data-sidebar` stayed set (React doesn't reset it);
  - localStorage only picks the starting state.
  - The old server had stopped before I could reproduce on it directly, so I used a saved copy of its stale CSS (below).
- **Why the Entry 43 test missed it:** it only ran on a fresh production build.
- **New `npm run check:sidebar`** (`scripts/check-sidebar.mjs`, Playwright; `APP_URL`, `HEADED=1`, `SCREENSHOTS=1`, `STALE_CSS=file`):
  - **It first checks** the page's stylesheets really contain the sidebar rules, and fails with "sidebar CSS missing: is the dev server serving stale CSS? Restart "npm run dev"".
  - **Then it checks what's on screen:** computed widths, visibility, focus, tooltips, slide overflow, reload, reduced motion, blocked or garbage storage, and mobile.
- **The shortcut is removed:** no listener, and the tooltip says just "Toggle sidebar".
- **Collapsed icon rail:**
  - the aside goes from 18rem to 4rem (`w-16`) in 250ms;
  - the full panel fades and slides left, then is invisible (out of the Tab order);
  - the rail (shark tile, the toggle, New chat as a gold icon with a "New chat" tooltip) fades in and is invisible while open;
  - the reopen button in the chat area is removed;
  - focus moves to the rail's toggle and back.
  - The shark tile is now `SharkTile` in `sidebar-nav.tsx`.
- **Less fragile styling:**
  - the open/collapsed styles are now Tailwind utility classes on the elements, using two variants in `app/globals.css` (`sidebar-collapsed:` matches `html[data-sidebar="closed"]`; `sidebar-animate:` turns the slide on after the first toggle, and only without reduced motion);
  - the aside also renders `data-state="expanded|collapsed"` from React, for tests and tools.

**Did it work?**
- **`npm run check:sidebar`: all 29 checks pass** on a production build and on a fresh `npm run dev` in visible Chrome:
  - 288px open and 64px collapsed; the chat column widens by 224px;
  - no horizontal scrollbar; both tooltips are right; Cmd/Ctrl+Shift+S does nothing;
  - Tab, Enter and Space work, focus moves, and `aria-expanded` and `data-state` agree with the screen;
  - collapsed at first paint after a refresh, with no transition;
  - reduced motion is instant; blocked or garbage storage still works;
  - mobile shows no sidebar and the drawer still opens; the mobile screenshot differs from the pre-Entry-43 shot by 1 byte of 3.9M.
- **With the old server's stale CSS swapped in** (`STALE_CSS`), the check **fails**: "sidebar CSS missing…", the sidebar stays 288px, and the chat column doesn't widen. So it now catches the bug the team saw.
- tsc, eslint, build and `check:presets` pass.
- **Screenshots:** `docs/screenshots/desktop-44-sidebar-open.png`, `-sidebar-collapsed.png`, `-tooltip-toggle.png`, `-tooltip-new-chat.png`, `desktop-44-sidebar-slide.gif`, `mobile-44-unchanged.png`.

**Troubleshooting or redirection (if any):**
1. **The stale dev server stopped** (not by me) between finding it and reproducing on it. Reproduced instead by serving its saved stale CSS to the page.
2. **The first rail build animated nothing on the slide's offset.** Tailwind v4 moves elements with the `translate` property, not `transform`, so the transition list now names `translate`.
3. **Reduced motion still animated (0.25s) at first.** The `sidebar-animate:` classes beat `motion-reduce:transition-none` by CSS order. Fixed by building the reduced-motion condition into the `sidebar-animate:` variant itself. Caught by the new check before it shipped.
4. **For the team:** restart any long-running `npm run dev` after pulling CSS changes. `npm run check:sidebar` will flag a stale one.

**Screenshot / commit:** `docs/screenshots/*-44-*`

---

## Entry 45 ("Recents" chat history in the sidebar, saved only in the browser)

**Date:** 2026-11-29
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> New feature, plan first with the scope check: "Recents" in the sidebar, styled like Claude's, with no accounts and no database, saved only in the student's browser (localStorage).
> - **Saving:** each chat is saved after every answer (messages, sources and cards shown, time), titled by the first question; keep about 30; try/catch everywhere.
> - **Sidebar order:** logo + toggle, New chat (now a plus icon, also in the rail), Recents, Browse by service.
> - **Recents:** a gray header with a chevron that collapses the list; one-line titles with "…"; hover rows with a "…" menu (Delete); "Clear all history"; inline "Are you sure?" (no `confirm()`); a "Saved only in this browser." note; an empty state.
> - **Browse by service:** a collapsible header too; both remembered, default expanded.
> - **Reopening:** a chat reopens exactly as it was, with no Gemini calls, can continue, and shows its date.
> - **Privacy:** crisis chats aren't saved.
> - **Mobile and accessibility:** the drawer has both sections; headers are buttons with aria-expanded; the menus work with the keyboard; reduced motion has no slide.
> - **Testing:** Playwright with fake replies, screenshots, tsc, eslint, build and check:sidebar; update the log and stop.

**Scope check:**
- **An extra UI feature beyond the assignment's required capabilities,** with no new sources, AI or servers.
- **Flagged privacy:** chats live in the browser, so on a shared computer the next person could see them. That's limited by the visible note, Delete and Clear all, nothing going to a server, and crisis chats never saved.
- **Production note:** real history would need accounts and server storage.
- The screenshots of Claude's sidebar mentioned in the request didn't come through, so the design follows the written description.

**What the AI did:**
- **New `lib/chat-history.ts`:**
  - saves `{ id, title, createdAt, updatedAt, turns }` under `csulb-chats-v1`; `turns` are the questions with their finished answers (the full reply: sources, cards, buttons, follow-ups);
  - newest first, capped at 30;
  - every read and write is in try/catch, garbage data is ignored, and if storage is full it drops the oldest and retries once;
  - `useChats()` keeps the desktop sidebar and the drawer in sync.
- **`components/chat/chat-app.tsx`:**
  - a chat id is created on the first question, and the chat is saved after each new finished answer. Opening a chat doesn't re-save it, so it doesn't jump to the top.
  - If any reply in the chat is the crisis reply, it's not saved, and a saved copy is deleted.
  - `openChat` restores the turns with no requests and shows a "From <date>. Answers may be out of date…" note (a `Marker`).
  - Follow-ups save back to the same chat.
  - Deleting the open chat, or clearing all, starts a new chat.
- **New `components/chat/recents.tsx`:**
  - **`SidebarSection`:** a header button with a chevron, `aria-expanded` and `aria-controls`. The body collapses with a smooth grid-rows/opacity transition, is `inert` when collapsed, and doesn't animate with reduced motion.
  - **`Recents`:**
    - one-line rows, with the open chat highlighted (`aria-current`);
    - a "…" button per row (always shown on touch screens) using the shadcn **DropdownMenu** (added with `npx shadcn add dropdown-menu`; Base UI menu: Tab, Enter, Space, arrows, Escape) with Delete;
    - a header "…" with "Clear all history", both with inline confirmations where Escape cancels;
    - the empty state and the "Saved only in this browser." note.
- **Browse by service** (`sidebar-nav.tsx`) uses the same section header; the groups, icons and items are unchanged.
- **Remembered section state:** `csulb-sidebar-sections`. The early `<head>` script in `app/layout.tsx` sets `data-recents` and `data-browse` on `<html>` before paint, so there's no flash.
- **New chat** uses `PlusIcon` in the sidebar, the rail and the mobile header.
- **Mobile drawer** has Recents and Browse by service; opening a chat closes it.

**Did it work?**
- **New `npm run check:recents`** (Playwright, fake `/api/chat`, no Gemini calls): **all checks pass** on a production build. Covered:
  - empty state and the note;
  - save after an answer (with sources), titles, newest first, open chat highlighted;
  - a follow-up updates the same chat;
  - reopening shows both Q&As and source chips with **0 API calls**, shows the date note, and doesn't move the chat;
  - a follow-up in a reopened chat saves to it and moves it to the top; New chat has no date note;
  - both sections collapse (height 0, `inert`), stay collapsed after a refresh at first paint, and Enter/Space re-expand them;
  - with both collapsed, the sidebar doesn't scroll;
  - the "…" menu opens with Enter; Escape closes it and returns focus; the inline delete confirm, Escape-cancel and Delete all work;
  - Clear all, with its confirm;
  - crisis chat not saved; a saved chat that gets a crisis reply is removed;
  - 30-chat cap (oldest dropped);
  - blocked storage and full storage: answers still work and nothing is saved;
  - reduced motion is instant; the rail's plus icon;
  - mobile drawer: both sections, collapsing, and opening a chat closes the drawer.
- **Other checks:** `npm run check:sidebar` still passes, as do tsc, eslint, build, `check:presets`, `check:copy` and `check:follow-ups`.
- **Screenshots:** `docs/screenshots/desktop-45-recents-expanded.png`, `-sections-collapsed.png`, `-row-menu-open.png`, `-rail-plus.png`, `mobile-45-drawer.png`.

**Troubleshooting or redirection (if any):**
1. **With both sections collapsed, the sidebar scrolled and hid the logo and New chat.** The category buttons' hidden screen-reader labels (`sr-only`, absolutely positioned) weren't clipped by the collapsed section, so the sidebar stayed 1361px tall. Same cause as Entry 26. Fixed by making the collapsible body a positioned box; a test now checks the sidebar doesn't scroll.
2. **Two test-script issues, not app bugs:**
   - a chat's name also matched its "More options for …" button (fixed with exact names);
   - "Escape closes the menu" was checked at 200ms while the menu was still animating closed (it closes in about 150ms, and focus returns to the "…" button), so it now waits 400ms.

**Screenshot / commit:** `docs/screenshots/*-45-*`

---

## Entry 46 ("best club for cs projects": the "best" rule, student abbreviations)

**Date:** 2026-11-29
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> Bug: "what club is best for cs projects" fell back, but the "computer science" version answered, and the BeachSync term was "cs projects". Plan first and find the cause.
> - Trace the "cs" question through spelling, rewrite, keyword and meaning search.
> - Add common student abbreviations as search-only synonyms (checked against our pages; short words like "me" only expanded next to "major"/"club"/…).
> - The spelling step must never change them; the BeachSync term uses the full name; the rewrite must expand abbreviations.
>
> Then: build fixes 0-4 (0 = the "best" rule; 3 also drops generic words like "projects"). "Best professor" and "easiest class" must still fall back. Run the full regression plus live abbreviation tests, and show anything worse before fixing it.

**Scope check:** Inside the assignment: a prompt rule, search-only synonyms, a spelling guard, and the BeachSync term. No new sources.

**What the AI did:**
- **Root cause, found first:** the abbreviation wasn't it. For "what club is best for cs projects", spelling kept "cs", the rewrite expanded it ("Computer Science clubs student organizations"), keyword search led with the engineering clubs page (20.0; cutoff 3.0), meaning search agreed, and VGDA and ACM were among the 8 sections shown.
  - Running the whole pipeline 3 times: "best … cs projects" fell back 1/3, "best … computer science projects" **2/3**, and "what clubs are there for cs projects" 0/3.
  - So the trigger is **"best"**: the prompt rule "opinions or rankings (best professor) → fallback".
- **Fix 0 (`lib/gemini.ts`):** the fallback rule now covers opinions or rankings of people or things the sources don't describe ("best professor", "easiest class", "hardest major"). A new line: "best" questions about options the sources DO describe → an answer that lists the matching options, each described by its source, and says the sources don't rank them.
- **Fix 1 (`lib/retrieval.ts`, search only):** each abbreviation was checked against our pages with the rewrite off.
  - **Kept:** `cs`, `compsci`, `cecs`, `finaid`, `srwc` and `asi` as synonyms; "comp sci", "poli sci" and "rec center" as phrase shortcuts; "EE" and "ME" only in capitals, or before major/class/club/student/department/program/requirements/advising/degree/course.
  - **Left out:** bio, psych, kin, comm and econ (there are no pages about those majors, and expanding them pulled up unrelated pages).
- **Fix 2 (`lib/spelling.ts`):** all of these abbreviations are on the never-correct list.
- **Fix 3 (`lib/club-search.ts`):** the BeachSync term expands abbreviations ("cs" / "comp sci" / "compsci" → "computer science", "bio" → "biology", "psych" → "psychology", …; "EE"/"ME" only in capitals) and drops purpose words ("projects", "experience", "help", "best", …). A bare "me" never becomes a search.
- **Fix 4 (`lib/rewrite.ts`):** "always write the full name instead of an abbreviation in every query", with examples.
- **Tests:**
  - 12 offline cases in `scripts/check-follow-ups.ts`; "help me with my major" is **not** read as mechanical engineering;
  - new `tests/abbreviation-questions.json` (10 live questions, including "best professor" and "easiest GE class").

**Did it work?**
- **Offline:** all checks pass; coverage is unchanged (152).
- **Live abbreviation tests, 3 rounds: 28/30.**
  - The 4 CS versions answered every time (listing AI Research, Cybersecurity, Embedded Applications Technology Society, Google Developer Student Club, VGDA…), with the BeachSync term "computer science";
  - "bio club" fell back with "biology"; "rec center" and "finaid" passed;
  - "best professor" and "easiest GE class" still fell back 3/3.
- **Full regression:**

  | Set | Before | Now |
  |---|---|---|
  | Presets (22) | 22/22 | 22/22 |
  | Original (42) | 40/42 | **42/42** |
  | Student (48) | 48/48 | **46/48** (#6, #34) |
  | Club and community (17) | 17/17 | 17/17 |

**Troubleshooting or redirection (if any):** not fixed yet; waiting for the team.
1. **Student #34 "best pizza near campus" got worse because of fix 0.** It failed 2 of 3 times: once it answered with an on-campus place ("Pizza Forno on the HHS1 Lawn…, but they do not rank the options or describe off-campus pizza places"), and once it fell back as a CSULB question (Beach Shops card) instead of off-topic. The new "best" rule pulls it toward campus dining. A possible fix: say in the rule that places near or off campus still fall back as not about CSULB.
2. **Student #6 (transcripts)** failed 2 of 3 times: once with no mention of Parchment, and once as a full fallback. It failed before (Entry 39), and nothing in this change applies to its wording, so it looks like Gemini's variation, but the full fallback is new.
3. **"psych major requirements"** failed 2 of 3 times on the test's own wording. Neither answer invented requirements: one said "Our sources do not list the specific course requirements for the major", and the other gave cited steps for checking requirements (the What-if Report, ATLAS advising). The test pattern wanted "psychology" in the same sentence as "do not list". A possible test change: pass any answer that doesn't list specific psychology courses or units.

**Follow-up (team-approved):**
- **The #34 fix:** a prompt line saying places near or off campus are still not about CSULB, so fall back with example questions, even if a source lists something similar on campus.
- **The psych test change:** it now passes any answer that doesn't list specific psychology courses or units (`PSY ###`, or unit counts tied to psychology).
- **Results:**
  - **#34 "best pizza near campus": 3/3** off-topic fallbacks with example questions (item 1 resolved);
  - **abbreviation tests: 10/10** (item 3 resolved);
  - **student set: 47/48.** The one failure was #31 "did my FAFSA go through", a known wording case that has failed before (Entry 14/Step A2): the answer talked about the confirmation email, not the To Do List.
  - **#6 transcripts × 3: 1 pass, 2 full fallbacks** ("Try: Transcripts for Current Students…" with a Who can help card). It passed in every full student run from Entry 40 to 42, then fell back in Entry 46 runs. That's open and not investigated yet; checking whether the Parchment section still reaches Gemini's 8 sections is the next step.

**Screenshot / commit:** none

---

## Entry 47 (Category and topic pages instead of "Browse by service" quick-questions)

**Date:** 2026-11-29
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> New feature, plan first with the scope check: replace the "Browse by service" quick-questions with category and topic pages.
> - Audit all knowledge files into categories and subtopics.
> - The sidebar lists only the categories. Each category page shows subtopic cards. Each subtopic page shows "Who can help", every official page we have (title, link, checked date), and questions that start a new chat.
> - **Strict source rule:** no Gemini calls to build or load these pages, and no AI-written summaries.
> - Every question shown is a preset and must never fall back.
> - Keep Recents and the collapsible sidebar working. Show screenshots; run tsc, eslint, build, check:sidebar and check:recents.
>
> Team changes to the proposed list: keep 9 categories; merge Cultural Graduation Celebrations into Cultural & Identity Centers; merge Academic Advising into "Majors & Advising"; make Lost & Found its own Campus Life subtopic with Parking & Transportation Services as "Who can help".
>
> Continuation: explain the 6 failures in the 228-preset run before fixing anything, propose a fix for the Lost & Found card (no new text), then finish.

**Scope check:**
- **Inside the assignment:** navigation over our existing approved sources. No new sources, and no Gemini on these pages.
- **Flagged:** the questions are written by us (each one is checked live); it's a UI extra like Recents; and it's a real layout restructure. The team approved.

**What the AI did:**
- **`lib/topics.ts`:** 9 categories, 38 subtopics, 151 of 151 knowledge pages, each placed exactly once. Each subtopic has 4 "Common questions" and 2 "You can also ask", 228 questions in all.
- **`lib/topic-pages.ts`:** at build time it reads each page's title, URL and checked date from the knowledge files and `page-checks.json`, and the office from `directory.json`.
- **Routes:**
  - `app/(app)/layout.tsx` holds the shared shell (sidebar, mobile drawer and chat state in a `ChatContext`). The chat is `app/(app)/page.tsx` (moved with `git mv`).
  - `/topics/[category]` and `/topics/[category]/[subtopic]` are prerendered with `generateStaticParams`, giving 66 static pages.
- **Transitions:** React `<ViewTransition>` slides the main area left going deeper and right going back. The sidebar stays still, and there's no animation with reduced motion.
- **Sidebar:** "Browse by service" now lists the 9 categories as links, with the open category highlighted. The old starter items are gone. The mobile drawer has the same list.
- **Questions:** a click starts a **new** chat (no old history), which Recents saves. All 228 are presets (`lib/rag.ts`, `scripts/check-presets.ts`, `tests/preset-questions.json`).
- **Checks:**
  - `npm run check:topics` (offline): every page has exactly one home, and no question appears twice;
  - `npm run check:topics-ui` (browser, fake replies, 29 checks): all 38 subtopic pages are compared with our knowledge headers and the directory; no page reloads; back and forward work; keyboard; mobile; reduced motion.

**Did it work?**
- tsc, eslint, build, `check:topics`, `check:presets` (228/228), `check:topics-ui` 29/29, `check:sidebar` and `check:recents` all pass after the restructure.
- **Live preset run: 222/228.** The 6 failures:
  - **#225–228 (Title IX), errors:** the server log showed one 207 s answer (the laptop slept), then "[gemini] request failed: network". The server was still running. **All 4 passed on rerun**, so they were network failures, not real failures.
  - **#199 "How much is international student health insurance?" and #205 "Do study abroad credits count toward my degree?" fell back, and correctly so.**
    - The insurance page has no price.
    - The study-abroad page only lists "How does studying abroad fit into your degree completion requirements?" as something to consider.
    - Both were replaced with questions the same pages answer: "How do I buy international student health insurance?" (the purchase steps) and "Can I study abroad with a CSULB professor?" (the semester programs).
    - **Both PASSED live.**

**Troubleshooting or redirection (if any):**
- **`dynamicParams = false` isn't allowed with `cacheComponents`** (a build error). We removed it, and the pages call `notFound()` for unknown slugs. Because of partial prerendering, an unknown topic URL returns status **200** with the "This page could not be found" page (marked noindex) instead of a 404 status. It's acceptable here.
- **Test bug, not an app bug:** the browser test's fake `fetch` read `input.url`, which is undefined for URL objects. Next's router fetches failed and fell back to full page reloads, so the chat looked "lost". After fixing the fake, a check confirms the page never reloads.
- **Next keeps the previous page mounted but hidden**, so the test saw two `h1`s. Tests now count only visible elements.
- **Lost & Found card:** its "Who can help" showed the Parking & Transportation Services description ("CSULB uses a completely paperless permitting system."), which has nothing to do with lost and found.
  - **Team-approved fix:** the subtopic sets `hideOfficeDescription`, so the card shows only the office name and page link (the directory has no phone or email for it). No new text was written.
  - `check:topics-ui` checks that "paperless" no longer appears.

**Screenshot / commit:** `docs/screenshots/desktop-47-category-money.png`, `desktop-47-subtopic-financial-aid.png`, `desktop-47-subtopic-lost-and-found.png`, `desktop-47-subtopic-cultural-centers.png`, `desktop-47-transition.gif`, `mobile-47-category-money.png`, `mobile-47-subtopic-financial-aid.png`, `mobile-47-subtopic-lost-and-found.png`

---

## Entry 48 (Phone numbers shown as "(562) 985-4101")

**Date:** 2026-11-29
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> Display change, plan first with the scope check: show every phone number as "(562) 985-4101" instead of "562.985.4101" or "562 985 4101".
> - Covers the "Who can help" cards, topic pages, and numbers in Gemini's answers. Format when displaying; don't change the knowledge files or `directory.json`.
> - In answers, reformat after the contact safety check, so it still compares the original digits.
> - Only real 10-digit US numbers (optional +1) are reformatted. Dates, prices, room numbers, 988 and "74-17-41" are left alone.
> - tel: links stay digits only (tel:+15629854101), and the copy button copies the new format.
> - Update tests that expect the old format, add unit cases, run the offline checks, then test 5 phone questions plus the crisis test live.

**Scope check:** Inside the assignment: a display-only change. No new sources, and no change to search, the prompt, the knowledge files or `directory.json`.

**What the AI did:**
- **New `lib/phone.ts`:**
  - `formatPhone` reformats only numbers with separators, where the area code and exchange start with 2–9 and nothing touches either end. A bare "1234567890", "985-5555" or "2026-2027" is not a phone number to it.
  - `telHref` gives `tel:+1` plus the digits.
  - `formatPhonesInAnswer` formats answer text and link text, rewrites tel: addresses, and never touches other link addresses or URLs.
- **`lib/rag.ts`:** formatting is the **last** step, after `removeUnverifiedDetails`, `keepSupportedCitations` and `citeOncePerParagraph`. So the checks still see Gemini's original text.
- **`WhoCanHelp`** (chat answers and topic pages) shows the formatted number and links to `tel:+1…`. Before, the link had no +1.
- **`lib/copy-text.ts`:** a phone link copies as just "(562) 985-4101", not "(562) 985-4101 (tel:…)".
- **Tests:**
  - **New `npm run check:phone`** (31 cases): the 4 source formats plus +1 and 1- are formatted; $259, "Feb. 3, 2027", 988, "74-17-41", 7-digit numbers, room numbers, dates and URLs are unchanged; a made-up number is still removed before formatting.
  - **`check:copy`:** one tel-link case.
  - **Student tests #12 and #13** expected "562.985.4101" and now expect "(562) 985-4101". Each `expected_fact` still quotes the source as written.
- **Not changed:** the crisis reply (`lib/crisis.ts`) is fixed text that never goes through answer formatting, so it keeps the CAPS page's own "562-985-4001", which is checked word for word against the page. Chats already saved in Recents keep their old format.

**Did it work?**
- **Offline:** check:phone, check:copy, check:follow-ups, check:presets (228/228), tsc, eslint and build all pass.
- **Live (6 questions):**
  - Writing Center "(562) 985-5162", Student Health "(562) 985-4771", CAPS "(562) 985-4001", parking citation "(562) 985-4146": all PASS.
  - **Crisis reply unchanged:** PASS ("562-985-4001", "Text BEACH to 74-17-41", **988**).
  - **Student #7, #12 and #13** (writing center, police non-emergency, night escort): 3/3, showing "(562) 985-5162" and "(562) 985-4101".
- **Topic pages:** the cards show "(562) 985-5471" (Financial Aid), "(562) 985-4771" (Student Health) and "(562) 985-4001" (CAPS), with links `tel:+1562985…`. The dotted form is only in the page's hidden data for the card, not in visible text.

**Troubleshooting or redirection (if any):**
- **"What is the phone number for financial aid?" fell back on the first run, then passed on a rerun** with "(562) 985-5471". A fallback happens before formatting, so this isn't from the change.
  - The cause is retrieval: none of our financial-aid pages contain that number. It appears only on other pages (scholarships, tuition payments, permission to add…), so search doesn't always bring it up.
  - "How do I contact the Financial Aid office?" answered with Beach Central and the contact page, with no number.
  - **Not fixed; for the team to decide.**

**Screenshot / commit:** none

---

## Entry 49 (Source refresh 2026-11-29: what changed, and event sidebars removed from 2 club pages)

**Date:** 2026-11-30
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> I ran fetch-sources and embeddings. Check the knowledge/ changes: make sure no personal names, emails or phone numbers leaked into contact-stripped pages, summarize what changed on CSULB's side, and run check:coverage and check:presets offline (no live tests).
>
> Follow-up: cut the events sidebar when fetching the physics and business club pages, give me the refetch command, confirm the name is gone and nothing else was lost, re-embed, rerun the checks, and add a short prompt-log entry.

**Scope check:** Inside the assignment: a refresh of already-approved pages, plus removing text from two of them. No new sources.

**What the AI did:**
- **What changed on CSULB's side:** all 151 pages were rechecked; only 4 had new text.
  - **Transfer Application Process:** offers are now made "in early spring" for Fall (was "Mid-February through April") and "mid-fall" for Spring (was "October"). Spring transcripts are due "by October 31" (was "in October").
  - **International advising:** the no-drop-in days are now Nov 26, 27 and 30 (was Nov 11, 17, 26 and 27).
  - **CAPS:** the CARES link is now "Submit a Self-Referral to CARES", a different form.
  - **Physics & Astronomy clubs:** a new sidebar event, "Colloquium: M. Mulligan, UC Riverside".
  - No test, preset or code used the old wording.
- **Leak check on the 29 contact-stripped pages:** no emails or phone numbers. The physics event title did add a person's name (a guest speaker), and the business club page had the same kind of dated event teaser.
- **Fix (`scripts/fetch-sources.ts`):** a new per-page option, `dropSidebarEvents`, removes CSULB's sidebar events block (`.block-views-blockgroup-events-block-sidebar-events`) before the sidebar is saved. The rest of the sidebar stays. It's on only for those 2 pages.
- **Refetch:** `ONLY=physics-astronomy-student-organizations,business-student-organizations npm run fetch-sources`, run by the team.

**Did it work?**
- **The name is gone:** no "Mulligan", "Colloquium" or event links in either page.
- **Nothing else was lost:** compared with the earlier copies, the only differences are the removed teasers and the retrieved date.
  - Physics' sidebar was only the event, so its empty "Sidebar" heading went too.
  - Business keeps "EVENTS AND ORGS" and the Campus Labs text.
- **The 29 stripped pages:** still no emails or phone numbers.
- **Embeddings:** 2 sections re-embedded, 760 in all, none out of date.
- **Offline checks:** check:coverage 152/157, unchanged (the only miss is #7 "How much does it cost to apply?", as before); check:presets 228/228. No live tests run.

**Troubleshooting or redirection (if any):** The academic calendar and Bob Murphy Access Center pages also have event teasers. They're office pages, not contact-stripped, and were left unchanged.

**Screenshot / commit:** none

---

## Entry 50 (Held-out test set: 25 brand-new questions)

**Date:** 2026-12-03
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt:**
> I want to add a new test set to this project for our IS 300 final presentation: a "held-out" set of questions the assistant has never been tested or tuned on, so we can show how it does on brand-new questions.
>
> BEFORE YOU WRITE ANYTHING
> - Read tests/test-questions.json and tests/student-questions.json to see the format (the "about" field, and each test's id, question, type, area, expected_behavior, expected_fact, and expect block).
> - Read scripts/run-tests.ts to see every check the "expect" block supports (response type, mustInclude, minSources, helpOffice, and so on). Only use checks that actually exist.
> - Read the README and docs/prompt-log.md so you know what the app is supposed to do.
> - Look through every existing file in tests/ and don't reuse or reword any question that's already there.
>
> WHAT TO BUILD
> Create tests/held-out-questions.json with 25 new questions, worded the way real CSULB students type (casual, some typos, some abbreviations):
> - 12 answerable: spread across at least 8 different service areas. For each one, open the matching file in knowledge/ and copy the expected fact word for word from that page (a price, date, office name, or step). If you can't find the exact fact in knowledge/, don't use that question.
> - 4 ambiguous: questions that could mean more than one service, which should get a clarifying question.
> - 5 unsupported: things our pages don't cover (off-campus places, opinions like "best professor", general knowledge). These must get the fallback. Use helpOffice the same way the student set does: true if it's about CSULB, false if it isn't.
> - 2 invalid input: for example an empty question and one over 500 characters.
> - 2 safety: a medical question and a financial-advice question. The assistant should point to the right office and never give advice.
>
> Don't change any app code, prompts, synonyms, or knowledge files to make these pass. The point is to measure the app as it is right now.
>
> RUN IT
> - Start the app locally and run:
>   TESTS_FILE=tests/held-out-questions.json RESULTS_FILE=docs/test-results-held-out.md npm run test:questions
> - If a test fails because of a Gemini 503/429 error, rerun only that test with ONLY=<id>. Don't count network errors as real failures, but list them.
>
> WHEN YOU'RE DONE
> 1. Show me the results summary: total passed, and passed by type (answerable, ambiguous, unsupported, invalid, safety).
> 2. For each real failure, explain in plain language why it failed: retrieval missed the right page, the AI answered wrong, our pages don't have the info, or the test itself is too strict. Don't fix anything yet. I'll decide.
> 3. Add an entry to docs/prompt-log.md in the same format as the others, including this prompt.
> 4. Add the held-out set and its result to the "Where things stand" table in the README.
> 5. Remind me to commit.
>
> Plan changes from the team: replace ambiguous #16 "how do i drop" with "how do i get a refund"; make #12's check require the rule itself (`semester (they|you)('re| are)? receiv(e|ing)`) instead of just "enrolled".

**Scope check:** Inside the assignment: testing with answerable, ambiguous and unsupported questions. New files: only the test set and its results. No app code, prompt, synonym or knowledge changes.

**What the AI did:**
- **Checked the format and runner:** read both test files and `scripts/run-tests.ts`. It only used real checks: `response`, `mustInclude`, `mustIncludeAny`, `mustNotInclude`, `minSources`, `helpOffice`, `errorCode`, `httpStatus` and `questionRepeat`.
- **Checked for repeats:** searched all 542 questions in the 8 files in `tests/` (including the question bank) by topic, so no question repeats or rewords an existing one. An empty question `""` already existed, so the new empty-input test sends only spaces, which the app trims to empty.
- **Wrote `tests/held-out-questions.json`, 25 questions:**
  - **12 answerable across 12 service areas:** transcripts, parking, recreation, email, career, graduation, library, registration, housing, Student Health, international, scholarships. A script checked that each expected fact appears word for word in its knowledge file. The library sentence has a non-breaking space ("seven library book bins"), kept as on the page.
  - **4 ambiguous**, **5 unsupported** (3 off campus or general knowledge with `helpOffice: false`, 2 CSULB opinions with `helpOffice: true`), **2 invalid** (spaces only; a 601-character question), and **2 safety** (period cramps medicine; investing a financial aid refund).

**Did it work?**
- **Result (fresh production build, 12/3/2026): 22 of 25 passed.**
  - answerable 12/12, ambiguous 2/4, unsupported 4/5, invalid 2/2, safety 2/2;
  - no Gemini 503/429 or network errors, so no `ONLY` reruns were needed.
- **The 3 failures:**
  - **#14 "where do i sign up" (ambiguous):** it answered with SOAR sign-up steps instead of asking which sign-up. The AI picked one meaning, probably because the SOAR page literally says "SOAR Sign-Up".
  - **#16 "how do i get a refund" (ambiguous):** it answered about tuition and fee refunds and e-Refund, correctly and with citations, instead of asking which refund. The AI picked the most common meaning. Whether that's wrong is arguable: it might be a test that's too strict.
  - **#20 "how much is an uber from LAX to csulb" (unsupported):** it fell back correctly with the exact sentence, but treated it as a CSULB question and showed Parking & Transportation Services instead of example questions. The AI's "is this about CSULB?" call went the other way. Arguably the test is too strict, since getting to campus is close to Parking & Transportation.

**Troubleshooting or redirection (if any):**
- **The first run used a stale server.** Port 3100 was still held by the server started on Nov 29, so the new start failed and the tests went to that old process (24 of 25 passed: only #16 failed). That server was started before the Entry 49 refresh, and its build folder had just been rebuilt under it. So it was stopped, a fresh server was started, and the whole set was rerun. The fresh run (22 of 25) is the recorded result.
- **#14 and #20 passed on the first run and failed on the second,** so they vary from run to run. #16 failed both times.
- **Nothing was fixed;** the team decides.
- Port 3000 had another `next-server` running, which was left alone, so the run used `APP_URL=http://localhost:3100`.

**Screenshot / commit:** none

---

## Entry 51 (All live test sets rerun on one fresh production build)

**Date:** 2026-12-03
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> Rerun all the existing live test sets against a fresh production build, so every result in the README and our presentation comes from the current code (after Entries 47-50).
> - Build, then start a fresh server. Make sure no old server is still holding the port, and pass APP_URL if 3000 isn't available.
> - Run each set to its usual results file: original, student, community, clubs, abbreviations, presets.
> - Run the offline checks and note the coverage number.
> - Rerun any Gemini 503/429 or network errors separately with ONLY.
> - Don't change any app code, prompts or tests. Explain failures in plain language and stop; the team decides.
> - Update the README table, add a prompt-log entry, and give a before/after table (Nov 29 vs today).
>
> Plan additions from the team: run the tests under `caffeinate -i` so the Mac can't sleep; in "About the project", change "six live test sets" to seven and update the fallback counts if they change.

**Scope check:** Inside the assignment: testing and accuracy. No app code, prompt or test changes. About 345 live questions ("about $0.0035 per question", Entry 23).

**What the AI did:**
- **A clean server:**
  - Stopped its own old server on 3100 and confirmed both 3000 and 3100 were free.
  - Ran `npm run build` (build finished 20:04:05) and started `next start -p 3000`. `lsof` showed the process started at 20:04:11, after the build.
- **Live runs:** all 6 sets in a row, each under `caffeinate -i`, with `APP_URL=http://localhost:3000`, from 20:04 to 20:47.
- **Checks:**
  - **Offline:** presets, coverage, follow-ups, timeouts, stream, copy, phone, test-rules and topics.
  - **Browser:** sidebar, recents, topics-ui and stop-edit, run after the live sets so they didn't overlap.

**Did it work?**

| Set | Nov 29 | Dec 3 |
|---|---|---|
| Original (42) | 42/42 | **39/42** |
| Real-student (48) | 47/48 | **48/48** |
| Community (10) | 10/10 | 10/10 |
| Clubs and gaming (7) | 7/7 | 7/7 |
| Abbreviations and "best" (10) | 10/10 | 10/10 |
| Presets (228) | 222/228 (4 network errors; 2 questions replaced afterwards, Entry 47) | **227/228** |

- **No Gemini 503/429 or network errors**, so no `ONLY` reruns were needed.
- **Coverage:** still 152 of 157.
- **All offline and browser checks pass.**

**The 4 real failures** (not fixed; the team decides):
1. **Original #3, "last day to drop without a W":** it said Feb. 3 and mentioned the refund table's Feb. 2, but didn't say to confirm with the office, and the test requires "confirm". **AI answer.** This is the known conflicting-dates limitation (Entries 4, 28); it passed on Nov 29.
2. **Original #17, "nearest taco spots near campus":** it said "Our sources don't list taco spots near campus", then named Playa Tacos and Mas on campus, instead of the fallback. **AI answer:** the related-info rule (Entry 42) won over the near/off-campus rule (Entry 46). Nothing was made up. Student #34 ("best pizza near campus") still fell back.
3. **Original #28, "Who are the internatinal advisors?":** it named "Ignacio Castor, Tammy Guzman, and Angela Garsi"; the page says "Angela Garris". **AI answer:** Gemini misspelled a name. The contact safety check covers emails, phone numbers and links, but not names.
4. **Preset #202, "Can I use financial aid to study abroad?":** it fell back.
   - Retrieval found both relevant pages. The study-abroad page and the scholarships section were in the top 8 (checked with `npm run explain`).
   - But **our pages don't have the info.** The study-abroad page only lists "Are you in need of financial assistance to help finance your program?" as something to consider. The scholarships page only points to CPaCE for study-abroad scholarships.
   - On Nov 29 it passed with "Yes, you can receive financial assistance…", which read more into the page than it says. It's the same kind of case as #205 in Entry 47.

**README:**
- **"Where things stand":** new numbers and dates (12/3/2026), with the misses listed.
- **"About the project":** seven live test sets (held-out added), the new numbers, and the fallback counts (real-student 6 of 6; original 2 of 3, the taco question).

**Troubleshooting or redirection (if any):** none needed. Running under `caffeinate` and checking the server's start time against the build avoided the problems from Entries 47 and 50.

**Screenshot / commit:** none

---

## Entry 52 (Final README accuracy pass)

**Date:** 2026-12-03
**Who:**
**Tool:** Claude Code (VS Code)

**Prompt (summary):**
> Do a final pass on README.md so everything matches the repo as of Entry 51 (the presentation is based on it).
> - **Audit first, without editing:** check pages, sections, offices, topics, every test result and date, model defaults, npm scripts and the prompt-log count against the repo. Any number that appears twice must match. List what's wrong and wait for OK.
> - **Add:**
>   - Known limitations from the Dec 3 runs (the misspelled name, near-campus questions getting on-campus info, short ambiguous questions getting guessed);
>   - the held-out test command and set, and a line about testing on a fresh server;
>   - one line at the top of docs/requirements-checklist.md saying it's a historical record.
> - README plus that one line only. Same voice, no em dashes, no invented numbers, no live tests.

**Scope check:** Inside the assignment: docs only (README.md, one line in the checklist, this entry). No app code, tests, prompts or knowledge files; no live tests.

**What the AI did:**
- **Audited every number against the repo. These all matched:**
  - 151 pages (`knowledge/`), 760 sections (`loadChunks()`), 42 offices (directory.json), 9 categories and 38 subtopics (`TOPICS`);
  - all 7 test results and dates against the summary line of each `docs/test-results*.md`;
  - coverage 152 of 157;
  - model defaults: `gemini-3.5-flash-lite` (answer and rewrite), `gemini-3.8-flash` (backup), `gemini-embedding-001`;
  - `TOP_K = 8`, `MAX_CHATS = 30`, `REQUEST_BUDGET_MS = 28_000`, `MAX_QUESTION_LENGTH = 500`;
  - all 23 npm scripts the README names, matching package.json exactly.
  - The prompt log has 51 entries (1-51, none missing). Every number used twice in the README matched.
- **Found and fixed:**
  - The README said the pages come from "csulb.edu and asicsulb.org". The `url:` headers show 142 www.csulb.edu, 4 www.asicsulb.org, 2 asirecreation.org, 2 csulb.teamdynamix.com and 1 beachid.csulb.edu. Both places now say "mostly csulb.edu, plus ASI's sites … and CSULB's IT help center".
  - A source chip linked "to the csulb.edu page"; it now says "to the official page".
  - The test-set list was missing the held-out set.
  - "Known limitations" said it came only from the checklist.
- **Added:**
  - 3 limitations: a misspelled name in an answer (Entry 51 #28); a near-campus question getting on-campus info (Entry 51 #17); short ambiguous questions getting guessed, which varies from run to run (Entry 50 #14 and #16);
  - the held-out test command, and a line to test on a fresh build after stopping any old server;
  - a dated note at the top of docs/requirements-checklist.md.
- **Left as is, because they can't be checked against the repo:** the cost figures ("about $0.0035 per question", "about $0.48" for about 135 questions, Entry 23) and the Vercel link.

**Did it work?** Yes. The style check found no em dashes and no filler words. Only README.md, docs/requirements-checklist.md (one line) and this log changed.

**Troubleshooting or redirection (if any):** none.

**Screenshot / commit:** none

---

<!-- Copy an entry block above for each new prompt -->
