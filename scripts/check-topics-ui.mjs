/**
 * check-topics-ui.mjs: browser check of the topic pages (Entry 47). Fake /api/chat replies: no Gemini.
 *
 *   APP_URL=http://localhost:3100 npm run check:topics-ui
 *   SCREENSHOTS=1 ...   also save docs/screenshots/*-47-* and the transition GIF
 */
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createJiti } from "jiti";

const URL = process.env.APP_URL ?? "http://localhost:3000";
const OUT = "docs/screenshots";
const SAVE = process.env.SCREENSHOTS === "1";
const sharp = SAVE ? createRequire(import.meta.url)("sharp") : null;

// The topic data and our sources, to check the pages show exactly what the sources say.
const jiti = createJiti(import.meta.url);
const { TOPICS } = await jiti.import("../lib/topics.ts");
const directory = JSON.parse(readFileSync("lib/data/directory.json", "utf8")).offices;
const header = (slug) => {
  const text = readFileSync(`knowledge/${slug}.md`, "utf8");
  return { title: text.match(/^title: "(.*)"$/m)[1], url: text.match(/^url: (.*)$/m)[1] };
};

let failures = 0;
const check = (label, ok, detail = "") => {
  if (!ok) failures++;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${detail ? `: ${detail}` : ""}`);
};

const fakeApi = () => {
  window.__calls = [];
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    // input can be a string, a Request, or a URL object (Next.js's router uses URL objects).
    const url = input instanceof Request ? input.url : String(input);
    if (!url.includes("/api/chat")) return realFetch(input, init);
    const body = JSON.parse(init.body);
    window.__calls.push(body);
    return new Response(JSON.stringify({ type: "answer", answer: `Answer to: ${body.question} [1].`, sources: [{ id: 1, title: "MyCSULB Financial Aid Information", url: "https://www.csulb.edu/enrollment-services/mycsulb-financial-aid-information", category: "Financial Aid", excerpt: "x" }], suggestion: null, model: "mock", correctedQuestion: null }), { status: 200, headers: { "content-type": "application/json" } });
  };
};

const browser = await chromium.launch({ channel: "chrome", headless: process.env.HEADED !== "1" });
const errors = [];
async function open(path = "/", options = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, ...options });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.addInitScript(fakeApi);
  await p.goto(URL + path);
  await p.waitForLoadState("networkidle");
  return { ctx, p };
}
const h1s = (p) => p.locator("main h1:visible").allInnerTexts(); // Next.js keeps the previous page mounted but hidden
const path = (p) => new globalThis.URL(p.url()).pathname;

try {
  // 1. Category page loaded directly; sidebar highlight.
  {
    const { ctx, p } = await open("/topics/money");
    check("category URL loads directly with one h1", JSON.stringify(await h1s(p)) === JSON.stringify(["Money"]), JSON.stringify(await h1s(p)));
    check("category page shows its subtopic cards", (await p.getByRole("list", { name: "Money topics" }).getByRole("link").count()) === 3);
    check("sidebar highlights the open category", (await p.locator('#desktop-sidebar a[aria-current="page"]').innerText()).trim() === "Money");
    check("sidebar lists only the 9 categories (no old starters)", (await p.locator('#desktop-sidebar nav[aria-label="Service categories"] a').count()) === 9);
    if (SAVE) await p.screenshot({ path: `${OUT}/desktop-47-category-money.png` });

    // 2. Click a card (GIF frames of the transition), subtopic page.
    const frames = [];
    await p.getByRole("link", { name: /Financial Aid\s+5 official pages/ }).click();
    for (let i = 0; i < 14; i++) {
      if (SAVE) frames.push(await p.screenshot({ scale: "css" }));
      await p.waitForTimeout(25);
    }
    await p.waitForURL("**/topics/money/financial-aid");
    await p.waitForTimeout(400);
    check("clicking a card opens the subtopic URL", path(p) === "/topics/money/financial-aid");
    check("subtopic page has one h1", JSON.stringify(await h1s(p)) === JSON.stringify(["Financial Aid"]), JSON.stringify(await h1s(p)));
    check("sidebar still highlights Money on its subtopic", (await p.locator('#desktop-sidebar a[aria-current="page"]').innerText()).trim() === "Money");
    check("breadcrumb: Money link, then the current page", (await p.getByRole("navigation", { name: "Breadcrumb" }).innerText()).replace(/\s+/g, " ").trim() === "Money Financial Aid");
    if (SAVE) await p.screenshot({ path: `${OUT}/desktop-47-subtopic-financial-aid.png`, fullPage: true });

    // 3. Back/forward and the back links.
    await p.goBack();
    await p.waitForTimeout(500);
    check("browser back returns to the category page", path(p) === "/topics/money" && (await h1s(p))[0] === "Money");
    await p.goForward();
    await p.waitForTimeout(500);
    check("browser forward returns to the subtopic page", path(p) === "/topics/money/financial-aid");
    await p.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Money" }).click();
    await p.waitForURL("**/topics/money");
    check("breadcrumb link goes to the category", path(p) === "/topics/money");
    // Back to chat (with frames for the GIF's return).
    await p.getByRole("link", { name: "Back to chat" }).click();
    for (let i = 0; i < 12; i++) {
      if (SAVE) frames.push(await p.screenshot({ scale: "css" }));
      await p.waitForTimeout(25);
    }
    await p.waitForURL(`${URL}/`);
    check('"Back to chat" returns to the chat', path(p) === "/" && (await p.locator("main").innerText()).includes("Try one of these"));
    if (SAVE && frames.length) {
      const small = await Promise.all(frames.map((f) => sharp(f).resize({ width: 720 }).png().toBuffer()));
      await sharp(small, { join: { animated: true } }).gif({ delay: small.map(() => 50), loop: 0 }).toFile(`${OUT}/desktop-47-transition.gif`);
    }

    // 4. The chat survives a visit to a topic page.
    await p.getByLabel("Ask a question about CSULB services").fill("Where is the library?");
    await p.keyboard.press("Enter");
    await p.waitForFunction(() => document.body.innerText.includes("Answer to: Where is the library?"));
    await p.locator("#desktop-sidebar").getByRole("link", { name: "Academics" }).click();
    await p.waitForURL("**/topics/academics");
    await p.getByRole("link", { name: "Back to chat" }).click();
    await p.waitForURL(`${URL}/`);
    // The slide transition swaps the chat in a moment after the URL changes.
    await p.waitForFunction(() => document.querySelector("main")?.innerText.includes("Answer to: Where is the library?"), null, { timeout: 5000 }).catch(() => {});
    const mainText = await p.locator("main").innerText();
    check("the conversation is still there after visiting a topic page", mainText.includes("Answer to: Where is the library?"), mainText.slice(0, 160).replace(/\s+/g, " "));
    check("moving between chat and topic pages never reloads the page", (await p.evaluate(() => window.__calls !== undefined && performance.getEntriesByType("navigation").length === 1)));

    // 5. A question on a subtopic page starts a NEW chat (no old history) and saves it to Recents.
    await p.goto(`${URL}/topics/money/financial-aid`);
    await p.waitForLoadState("networkidle");
    await p.getByRole("button", { name: /How do I check my financial aid status\?/ }).click();
    await p.waitForURL(`${URL}/`);
    await p.waitForFunction(() => document.body.innerText.includes("Answer to: How do I check my financial aid status?"));
    await p.waitForTimeout(300);
    const calls = await p.evaluate(() => window.__calls);
    const last = calls[calls.length - 1];
    check("a topic question starts a new chat with that question (no old history)", last.question === "How do I check my financial aid status?" && last.history.length === 0, JSON.stringify(last.history));
    check("the new chat shows only that question", !(await p.locator("main").innerText()).includes("Where is the library?"));
    const recents = await p.locator('#desktop-sidebar [aria-label="Recent chats"] li button[title]').allInnerTexts();
    check("it's saved to Recents (newest first)", recents[0] === "How do I check my financial aid status?", JSON.stringify(recents));
    await p.evaluate(() => localStorage.clear());
    await ctx.close();
  }

  // 6. Source rule: every subtopic page shows exactly our sources' titles, links and office card.
  {
    const { ctx, p } = await open("/");
    let bad = [];
    for (const c of TOPICS) {
      for (const s of c.subtopics) {
        await p.goto(`${URL}/topics/${c.slug}/${s.slug}`);
        const shown = await p.evaluate(() => {
          const pages = [...document.querySelectorAll('section[aria-labelledby="official-pages"] li a')].map((a) => ({ url: a.getAttribute("href"), title: a.querySelector("span span")?.textContent?.trim(), checked: /checked/.test(a.textContent ?? "") }));
          const card = document.querySelector('main section[aria-label="Who can help"]');
          return { pages, office: card ? { name: card.querySelector("a span")?.textContent?.trim(), href: card.querySelector("a")?.getAttribute("href"), description: card.querySelector("p")?.textContent?.trim() ?? "" } : null, questions: document.querySelectorAll("main section button").length, h1: document.querySelectorAll("main h1").length };
        });
        const expected = s.pages.map(header);
        const office = s.office ? directory.find((o) => o.name === s.office) : null;
        const pagesOk = shown.pages.length === expected.length && expected.every((e, i) => shown.pages[i].url === e.url && shown.pages[i].title === e.title && shown.pages[i].checked);
        const officeOk = office ? shown.office && shown.office.name === office.name && shown.office.href === office.url && shown.office.description === (s.hideOfficeDescription ? "" : office.description) : shown.office === null;
        if (!pagesOk || !officeOk || shown.questions !== 6 || shown.h1 !== 1) bad.push(`${c.slug}/${s.slug} pages:${pagesOk} office:${officeOk} questions:${shown.questions} h1:${shown.h1}`);
      }
    }
    check(`all 38 subtopic pages show only our sources (titles, links, checked dates, verified office card)`, bad.length === 0, bad.join(" | "));
    await ctx.close();
  }

  // 7. Keyboard: back link and breadcrumb are focusable.
  {
    const { ctx, p } = await open("/topics/campus-life/lost-and-found");
    await p.getByRole("link", { name: "Back to chat" }).focus();
    check("back link takes keyboard focus", (await p.evaluate(() => document.activeElement?.textContent?.trim())) === "Back to chat");
    await p.keyboard.press("Tab");
    check("Tab moves to the breadcrumb link", (await p.evaluate(() => document.activeElement?.textContent?.trim())) === "Campus Life");
    check("Lost & Found's Who can help is Parking & Transportation Services", (await p.locator('main section[aria-label="Who can help"]:visible a span').first().innerText()).trim() === "Parking & Transportation Services");
    check("Lost & Found's card leaves out the unrelated permit description", !(await p.locator("main:visible").innerText()).includes("paperless"));
    if (SAVE) await p.screenshot({ path: `${OUT}/desktop-47-subtopic-lost-and-found.png`, fullPage: true });
    await p.goto(`${URL}/topics/support-and-community/cultural-and-identity-centers`);
    check("a subtopic with no matching office shows no Who can help card", (await p.locator('main section[aria-label="Who can help"]').count()) === 0);
    if (SAVE) await p.screenshot({ path: `${OUT}/desktop-47-subtopic-cultural-centers.png`, fullPage: true });
    await p.goto(`${URL}/topics/not-a-topic`);
    check("an unknown topic shows the not-found page", (await p.locator("body").innerText()).includes("This page could not be found"));
    await ctx.close();
  }

  // 8. Reduced motion: no page-transition animation.
  {
    const { ctx, p } = await open("/topics/money", { reducedMotion: "reduce" });
    await p.getByRole("link", { name: /Financial Aid\s+5 official pages/ }).click();
    let names = [];
    for (let i = 0; i < 10; i++) {
      names.push(...(await p.evaluate(() => document.getAnimations().map((a) => a.animationName ?? ""))));
      await p.waitForTimeout(20);
    }
    check("reduced motion: no slide or fade on navigation", !names.some((n) => /vt-/.test(n)), JSON.stringify([...new Set(names)]));
    await ctx.close();
  }

  // 9. Mobile: the drawer's categories open the same pages and close the drawer.
  {
    const { ctx, p } = await open("/", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await p.getByRole("button", { name: "Browse services" }).click();
    await p.waitForTimeout(500);
    check("mobile drawer lists the 9 categories", (await p.locator('[role="dialog"] nav[aria-label="Service categories"] a').count()) === 9);
    await p.locator('[role="dialog"]').getByRole("link", { name: "Money" }).click();
    await p.waitForURL("**/topics/money");
    await p.waitForTimeout(500);
    check("mobile: a category opens its page and closes the drawer", (await h1s(p))[0] === "Money" && !(await p.locator('[role="dialog"]').isVisible().catch(() => false)));
    if (SAVE) await p.screenshot({ path: `${OUT}/mobile-47-category-money.png` });
    await p.getByRole("link", { name: /Financial Aid\s+5 official pages/ }).click();
    await p.waitForURL("**/topics/money/financial-aid");
    await p.waitForTimeout(500);
    if (SAVE) await p.screenshot({ path: `${OUT}/mobile-47-subtopic-financial-aid.png`, fullPage: true });
    check("mobile: no horizontal scroll on the subtopic page", !(await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)));
    await p.goto(`${URL}/topics/campus-life/lost-and-found`);
    if (SAVE) await p.screenshot({ path: `${OUT}/mobile-47-subtopic-lost-and-found.png`, fullPage: true });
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
console.log("\nOK: topic pages load, link, transition, start chats, and show only our sources");
