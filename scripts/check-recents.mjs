/**
 * check-recents.mjs: browser check of "Recents" (Entry 45). Fake /api/chat replies: no Gemini calls.
 *
 *   APP_URL=http://localhost:3100 npm run check:recents
 *   HEADED=1 ...        run in a visible Chrome window
 *   SCREENSHOTS=1 ...   also save docs/screenshots/*-45-*
 */
import { chromium } from "playwright";

const URL = process.env.APP_URL ?? "http://localhost:3000";
const OUT = "docs/screenshots";
const SAVE = process.env.SCREENSHOTS === "1";
const KEY = "csulb-chats-v1";

let failures = 0;
const check = (label, ok, detail = "") => {
  if (!ok) failures++;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${detail ? `: ${detail}` : ""}`);
};

// A fake /api/chat: answers any question; "I feel unsafe" gets the crisis reply. Counts calls.
const fakeApi = () => {
  window.__calls = 0;
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = typeof input === "string" ? input : input.url;
    if (!url.includes("/api/chat")) return realFetch(input, init);
    window.__calls++;
    const { question } = JSON.parse(init.body);
    const crisis = /unsafe/i.test(question);
    const reply = crisis
      ? { type: "answer", crisis: true, answer: "I'm really sorry you're dealing with this. **If you are in immediate danger, call 911.** CAPS: 562-985-4001 [1].", sources: [{ id: 1, title: "CAPS Crisis Intervention", url: "https://www.csulb.edu/student-affairs/counseling-and-psychological-services/crisis-intervention", category: "Wellness & Access", excerpt: "x" }], suggestion: null, model: null, correctedQuestion: null }
      : {
          type: "answer",
          answer: `Answer to: ${question}. A student semester parking permit is **$259** [1].`,
          sources: [{ id: 1, title: "Permit Fee Schedule (2026-27)", url: "https://www.csulb.edu/parking-and-transportation-services/permit-fee-schedule-2026-27", category: "Parking & Transportation", excerpt: "Student Semester: $259", checked: "2026-11-23" }],
          suggestion: null, model: "mock", correctedQuestion: null,
          followUps: ["How do I buy a parking permit?"],
        };
    return new Response(JSON.stringify(reply), { status: 200, headers: { "content-type": "application/json" } });
  };
};

const browser = await chromium.launch({ channel: "chrome", headless: process.env.HEADED !== "1" });
const errors = [];
async function open(options = {}, { blockStorage = false, fullStorage = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, ...options });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.addInitScript(fakeApi);
  if (blockStorage) await p.addInitScript(() => Object.defineProperty(window, "localStorage", { get() { throw new Error("blocked"); } }));
  if (fullStorage) await p.addInitScript(() => { const real = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === "csulb-chats-v1") throw new DOMException("full", "QuotaExceededError"); return real.call(this, k, v); }; });
  await p.goto(URL);
  await p.waitForLoadState("networkidle");
  return { ctx, p };
}
const ask = async (p, q) => {
  await p.getByLabel("Ask a question about CSULB services").fill(q);
  await p.keyboard.press("Enter");
  await p.waitForFunction((text) => document.body.innerText.includes(text), q.includes("unsafe") ? "immediate danger" : `Answer to: ${q}`, { timeout: 10000 });
  await p.waitForTimeout(300);
};
const stored = (p) => p.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) ?? "[]"); } catch { return "blocked"; } }, KEY);
const titles = (p, scope = "#desktop-sidebar") => p.locator(`${scope} [aria-label="Recent chats"] li button[title]`).allInnerTexts();
const section = (p, name, scope = "#desktop-sidebar") => p.locator(`${scope} section[data-section="${name}"]`);
const header = (p, name, scope) => section(p, name, scope).locator("button[aria-expanded]").first();
const bodyHeight = (p, name, scope = "#desktop-sidebar") => section(p, name, scope).locator('[id$="-body"]').evaluate((el) => el.getBoundingClientRect().height);

try {
  // 1. Empty state, then save.
  {
    const { ctx, p } = await open();
    check("empty state shows when there are no chats", await p.locator("#desktop-sidebar").getByText("No chats yet").isVisible());
    check('note "Saved only in this browser." is shown', await p.locator("#desktop-sidebar").getByText("Saved only in this browser.").isVisible());
    await ask(p, "How much is a semester student parking permit?");
    let s = await stored(p);
    check("chat saved after the answer (with sources)", s.length === 1 && s[0].turns.length === 2 && s[0].turns[1].response.sources.length === 1, `${s.length} chats`);
    check("title is the first question", (await titles(p))[0] === "How much is a semester student parking permit?", JSON.stringify(await titles(p)));
    check("the open chat is highlighted", (await p.locator('#desktop-sidebar [aria-current="page"]').count()) === 1);
    await ask(p, "Is there a daily permit?");
    s = await stored(p);
    check("a follow-up updates the same chat", s.length === 1 && s[0].turns.length === 4);
    // second chat
    await p.locator("#desktop-sidebar").getByRole("button", { name: "New chat" }).click();
    await ask(p, "Where is the library?");
    check("newest chat first", JSON.stringify(await titles(p)) === JSON.stringify(["Where is the library?", "How much is a semester student parking permit?"]), JSON.stringify(await titles(p)));
    if (SAVE) {
      await p.locator("#desktop-sidebar li").first().hover();
      await p.waitForTimeout(300);
      await p.screenshot({ path: `${OUT}/desktop-45-recents-expanded.png` });
    }

    // 2. Reopen: exact, no API calls, date note; follow-up continues it and moves it to the top.
    const callsBefore = await p.evaluate(() => window.__calls);
    await p.locator("#desktop-sidebar").getByRole("button", { name: "How much is a semester student parking permit?", exact: true }).click();
    await p.waitForTimeout(500);
    const text = await p.locator("main").innerText();
    check("reopened chat shows both questions and answers", text.includes("Answer to: How much is a semester") && text.includes("Answer to: Is there a daily permit?"));
    check("reopened chat shows its source chip", (await p.getByRole("list", { name: "Sources for this answer" }).count()) === 2);
    check("reopening made no API calls", (await p.evaluate(() => window.__calls)) === callsBefore);
    check("reopened chat shows its date note", /From [A-Z][a-z]{2} \d{1,2}, \d{4}\. Answers may be out of date/.test(text));
    check("reopening doesn't move it to the top", (await titles(p))[0] === "Where is the library?");
    await ask(p, "How do I buy a parking permit?");
    s = await stored(p);
    check("follow-up in a reopened chat saves to it and moves it to the top", s.length === 2 && s[0].title.startsWith("How much is a semester") && s[0].turns.length === 6, JSON.stringify(s.map((c) => [c.title, c.turns.length])));
    check("New chat starts fresh (no date note)", await (async () => { await p.locator("#desktop-sidebar").getByRole("button", { name: "New chat" }).click(); await p.waitForTimeout(300); return !(await p.locator("main").innerText()).includes("Answers may be out of date"); })());

    // 3. Collapse both sections, remembered after refresh (first paint), reduced-motion handled below.
    await header(p, "recents").click();
    await header(p, "browse").click();
    await p.waitForTimeout(400);
    check("Recents collapses to just its header", (await bodyHeight(p, "recents")) === 0 && (await header(p, "recents").getAttribute("aria-expanded")) === "false");
    check("Browse by service collapses to just its header", (await bodyHeight(p, "browse")) === 0 && (await header(p, "browse").getAttribute("aria-expanded")) === "false");
    check("collapsed items are out of the Tab order (inert)", await section(p, "recents").locator('[id$="-body"]').evaluate((el) => el.inert));
    // Entry 45: with both collapsed, the sidebar must not scroll (the logo and New chat stay in view).
    const panel = await p.evaluate(() => { const el = document.getElementById("sidebar-toggle-full").closest("div.absolute"); return { scrollTop: el.scrollTop, scrollHeight: el.scrollHeight, clientHeight: el.clientHeight, toggleTop: document.getElementById("sidebar-toggle-full").getBoundingClientRect().top }; });
    check("both collapsed: sidebar doesn't scroll, logo and toggle stay at the top", panel.scrollTop === 0 && panel.scrollHeight <= panel.clientHeight && panel.toggleTop > 0, JSON.stringify(panel));
    if (SAVE) await p.screenshot({ path: `${OUT}/desktop-45-sections-collapsed.png` });
    await p.reload({ waitUntil: "domcontentloaded" });
    check("after refresh: both still collapsed at first paint", (await bodyHeight(p, "recents")) === 0 && (await bodyHeight(p, "browse")) === 0);
    await p.waitForLoadState("networkidle");
    check("after refresh: headers say collapsed (aria-expanded=false)", (await header(p, "recents").getAttribute("aria-expanded")) === "false" && (await header(p, "browse").getAttribute("aria-expanded")) === "false");
    await header(p, "recents").focus();
    await p.keyboard.press("Enter");
    await header(p, "browse").focus();
    await p.keyboard.press("Space");
    await p.waitForTimeout(400);
    check("Enter/Space on the headers expand them again", (await bodyHeight(p, "recents")) > 0 && (await bodyHeight(p, "browse")) > 0);

    // 4. "…" menu: Delete with inline confirm (keyboard), Cancel, then Delete.
    const firstTitle = (await titles(p))[0];
    const more = p.getByRole("button", { name: `More options for ${firstTitle}` });
    await more.focus();
    await p.keyboard.press("Enter");
    await p.waitForTimeout(300);
    check('"…" opens with Enter and shows Delete', await p.getByRole("menuitem", { name: "Delete" }).isVisible());
    if (SAVE) await p.screenshot({ path: `${OUT}/desktop-45-row-menu-open.png`, clip: { x: 0, y: 0, width: 640, height: 520 } });
    await p.keyboard.press("Escape");
    await p.waitForTimeout(400); // the menu animates closed (~100-200ms)
    check("Escape closes the menu and returns focus to the \u2026 button", (await p.getByRole("menuitem", { name: "Delete" }).count()) === 0 && (await p.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? "")).startsWith("More options for"));
    await more.click();
    await p.getByRole("menuitem", { name: "Delete" }).click();
    await p.waitForTimeout(200);
    check('inline "Delete this chat?" appears (no browser dialog)', await p.getByText("Delete this chat?").isVisible());
    await p.keyboard.press("Escape");
    await p.waitForTimeout(200);
    check("Escape cancels the delete", (await titles(p)).length === 2);
    await more.click();
    await p.getByRole("menuitem", { name: "Delete" }).click();
    await p.locator("#desktop-sidebar").getByRole("button", { name: "Delete", exact: true }).click();
    await p.waitForTimeout(200);
    check("Delete removes the chat", (await titles(p)).length === 1 && (await stored(p)).length === 1);

    // 5. Clear all.
    await p.getByRole("button", { name: "More options for Recents" }).click();
    await p.getByRole("menuitem", { name: "Clear all history" }).click();
    check('inline "Clear all 1 chat?" appears', await p.getByText("Clear all 1 chat?").isVisible());
    await p.locator("#desktop-sidebar").getByRole("button", { name: "Clear", exact: true }).click();
    await p.waitForTimeout(200);
    check("Clear all empties history and shows the empty state", (await stored(p)).length === 0 && (await p.locator("#desktop-sidebar").getByText("No chats yet").isVisible()));

    // 6. Crisis chat is not saved; a saved chat that gets a crisis reply is removed.
    await p.locator("#desktop-sidebar").getByRole("button", { name: "New chat" }).click();
    await ask(p, "I feel unsafe");
    check("a crisis chat is not saved", (await stored(p)).length === 0);
    await p.locator("#desktop-sidebar").getByRole("button", { name: "New chat" }).click();
    await ask(p, "Where is the library?");
    check("(a normal chat is saved)", (await stored(p)).length === 1);
    await ask(p, "I feel unsafe");
    check("a saved chat that then gets a crisis reply is removed", (await stored(p)).length === 0);

    // 7. 30-chat cap.
    await p.evaluate((k) => {
      const chats = Array.from({ length: 30 }, (_, i) => ({ id: `old-${i}`, title: `Old chat ${i}`, createdAt: 1000 + i, updatedAt: 1000 + i, turns: [{ role: "user", content: `q${i}` }, { role: "assistant", question: `q${i}`, response: { type: "answer", answer: "a", sources: [], suggestion: null, model: "mock", correctedQuestion: null } }] }));
      localStorage.setItem(k, JSON.stringify(chats));
    }, KEY);
    await p.reload();
    await p.waitForLoadState("networkidle");
    await ask(p, "Newest question");
    const capped = await stored(p);
    check("keeps at most 30 chats, dropping the oldest", capped.length === 30 && capped[0].title === "Newest question" && !capped.some((c) => c.id === "old-0"), `${capped.length} chats`);
    await p.evaluate((k) => localStorage.removeItem(k), KEY);
    await ctx.close();
  }

  // 8. Blocked storage and full storage: the app still works.
  for (const [label, opt] of [["blocked storage", { blockStorage: true }], ["full storage", { fullStorage: true }]]) {
    const { ctx, p } = await open({}, opt);
    await ask(p, "How much is a semester student parking permit?");
    check(`${label}: answers still work, nothing saved, empty state`, (await p.locator("main").innerText()).includes("Answer to:") && (await p.locator("#desktop-sidebar").getByText("No chats yet").isVisible()));
    await header(p, "recents").click();
    await p.waitForTimeout(300);
    check(`${label}: sections still collapse`, (await bodyHeight(p, "recents")) === 0);
    await ctx.close();
  }

  // 9. Reduced motion: no slide.
  {
    const { ctx, p } = await open({ reducedMotion: "reduce" });
    await header(p, "browse").click();
    await p.waitForTimeout(30);
    check("reduced motion: section collapses instantly", (await bodyHeight(p, "browse")) === 0);
    await p.evaluate(() => localStorage.clear());
    await ctx.close();
  }

  // 10. Collapsed rail: plus icon.
  {
    const { ctx, p } = await open();
    await p.locator("#sidebar-toggle-full").click();
    await p.waitForTimeout(500);
    check("rail New chat uses the plus icon", (await p.locator("#sidebar-new-chat-rail svg").getAttribute("class"))?.includes("lucide-plus"));
    if (SAVE) await p.screenshot({ path: `${OUT}/desktop-45-rail-plus.png`, clip: { x: 0, y: 0, width: 640, height: 320 } });
    await p.locator("#sidebar-toggle-rail").click();
    await p.evaluate(() => localStorage.clear());
    await ctx.close();
  }

  // 11. Mobile drawer: Recents + Browse, collapsing, opening a chat.
  {
    const { ctx, p } = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await ask(p, "How much is a semester student parking permit?");
    await p.getByRole("button", { name: "New chat" }).click();
    await p.getByRole("button", { name: "Browse services" }).click();
    await p.waitForTimeout(500);
    const drawer = '[role="dialog"]';
    check("mobile drawer shows Recents with the chat", (await titles(p, drawer)).length === 1);
    check("mobile drawer shows Browse by service", await section(p, "browse", drawer).isVisible());
    if (SAVE) await p.screenshot({ path: `${OUT}/mobile-45-drawer.png` });
    await header(p, "browse", drawer).click();
    await p.waitForTimeout(400);
    check("mobile: Browse by service collapses", (await bodyHeight(p, "browse", drawer)) === 0);
    await p.locator(drawer).getByRole("button", { name: "How much is a semester student parking permit?", exact: true }).click();
    await p.waitForTimeout(500);
    check("mobile: opening a chat closes the drawer and shows it", !(await p.locator(drawer).isVisible().catch(() => false)) && (await p.locator("main").innerText()).includes("Answer to:"));
    await p.evaluate(() => localStorage.clear());
    await ctx.close();
  }
} finally {
  await browser.close();
}
check("no page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
if (failures) {
  console.log(`\n${failures} check(s) failed`);
  process.exit(1);
}
console.log("\nOK: Recents saves, reopens, deletes, clears, and collapses, in this browser only");
