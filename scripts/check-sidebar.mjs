/**
 * check-sidebar.mjs: browser check of the collapsible desktop sidebar (Entries 43-44). No Gemini calls.
 *
 *   APP_URL=http://localhost:3000 npm run check:sidebar     (works with `npm run dev` or `npm run start`)
 *   HEADED=1 ...          run in a visible Chrome window
 *   SCREENSHOTS=1 ...     also save docs/screenshots/*-44-* and the slide GIF
 *   STALE_CSS=file.css    serve this CSS instead of the app's (to prove the check catches stale CSS)
 *
 * Entry 44: the Entry 43 test only checked a fresh production build, so it missed a long-running
 * `next dev` server that served old CSS without the sidebar rules (the toggle then did nothing on
 * screen). This check first confirms the sidebar rules are really in the page's stylesheets, and
 * then checks what's actually on screen (computed widths and visibility), not just attributes.
 */
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const URL = process.env.APP_URL ?? "http://localhost:3000";
const OUT = "docs/screenshots";
const SAVE = process.env.SCREENSHOTS === "1";
const STALE_CSS = process.env.STALE_CSS ? readFileSync(process.env.STALE_CSS, "utf8") : null;
const sharp = SAVE ? createRequire(import.meta.url)("sharp") : null;

let failures = 0;
const check = (label, ok, detail = "") => {
  if (!ok) failures++;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${detail ? `: ${detail}` : ""}`);
};

const browser = await chromium.launch({ channel: "chrome", headless: process.env.HEADED !== "1" });
const errors = [];
async function page(options = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, ...options });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  if (STALE_CSS) await p.route("**/*.css", (route) => route.fulfill({ status: 200, contentType: "text/css", body: STALE_CSS }));
  return { ctx, p };
}
const ui = (p) =>
  p.evaluate(() => {
    const aside = document.getElementById("desktop-sidebar");
    const full = document.getElementById("sidebar-toggle-full")?.closest("div.absolute");
    const rail = document.getElementById("sidebar-toggle-rail")?.closest("div.absolute");
    let rules = 0;
    for (const sheet of document.styleSheets) {
      try {
        for (const r of sheet.cssRules) if (/data-sidebar(=|="|\])closed|data-sidebar-ready/.test(r.cssText)) rules++;
      } catch {}
    }
    const cs = (el) => (el ? getComputedStyle(el) : null);
    return {
      sidebarRules: rules,
      htmlAttr: document.documentElement.getAttribute("data-sidebar"),
      dataState: aside?.dataset.state,
      asideWidth: aside?.getBoundingClientRect().width,
      mainWidth: document.querySelector("main")?.getBoundingClientRect().width,
      fullVisibility: cs(full)?.visibility,
      railVisibility: cs(rail)?.visibility,
      railText: rail?.innerText.trim() ?? "",
      fullExpanded: document.getElementById("sidebar-toggle-full")?.getAttribute("aria-expanded"),
      railExpanded: document.getElementById("sidebar-toggle-rail")?.getAttribute("aria-expanded"),
      togglesOutsideSidebar: [...document.querySelectorAll('[aria-label="Toggle sidebar"]')].filter((b) => !aside?.contains(b) && b.getBoundingClientRect().width > 0).length,
      transition: cs(aside)?.transitionDuration,
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
    };
  });
const waitSlide = (p) => p.waitForTimeout(450);

try {
  // 1. The CSS is really there, and the sidebar starts open.
  {
    const { ctx, p } = await page();
    await p.goto(URL);
    await p.waitForLoadState("networkidle");
    await p.waitForTimeout(500);
    let s = await ui(p);
    check("sidebar CSS rules are in the page's stylesheets", s.sidebarRules > 0, s.sidebarRules > 0 ? `${s.sidebarRules} rules` : 'sidebar CSS missing: is the dev server serving stale CSS? Restart "npm run dev"');
    check("starts open: sidebar 288px wide, full panel visible, rail hidden", s.asideWidth === 288 && s.fullVisibility === "visible" && s.railVisibility === "hidden", JSON.stringify({ width: s.asideWidth, full: s.fullVisibility, rail: s.railVisibility }));
    check("no toggle button outside the sidebar", s.togglesOutsideSidebar === 0, `${s.togglesOutsideSidebar} found`);
    check("open: aria-expanded is true", s.fullExpanded === "true", s.fullExpanded);
    const openMain = s.mainWidth;
    if (SAVE) await p.screenshot({ path: `${OUT}/desktop-44-sidebar-open.png` });

    // Tooltip on the full sidebar's toggle (no keyboard shortcut text).
    await p.locator("#sidebar-toggle-full").hover();
    await p.waitForTimeout(1000);
    const tip1 = (await p.locator('[data-slot="tooltip-content"]').innerText().catch(() => "")).trim();
    check('toggle tooltip says just "Toggle sidebar"', tip1 === "Toggle sidebar", JSON.stringify(tip1));
    if (SAVE) await p.screenshot({ path: `${OUT}/desktop-44-tooltip-toggle.png`, clip: { x: 0, y: 0, width: 640, height: 200 } });
    await p.mouse.move(900, 600);
    await p.waitForTimeout(300);

    // 2. Collapse: frames for the GIF, and no horizontal scrollbar at any frame.
    const frames = [];
    let overflow = false;
    await p.locator("#sidebar-toggle-full").click();
    for (let i = 0; i < 14; i++) {
      if (SAVE) frames.push(await p.screenshot({ scale: "css" }));
      overflow ||= (await ui(p)).overflowX;
      await p.waitForTimeout(25);
    }
    await waitSlide(p);
    s = await ui(p);
    check("click collapses: sidebar is the 64px rail on screen", s.asideWidth === 64, `${s.asideWidth}px`);
    check("collapsed: chat column widened by 224px", Math.round(s.mainWidth - openMain) === 224, `${openMain} -> ${s.mainWidth}`);
    check("collapsed: full panel invisible, rail visible", s.fullVisibility === "hidden" && s.railVisibility === "visible", JSON.stringify({ full: s.fullVisibility, rail: s.railVisibility }));
    check("collapsed: React data-state and aria-expanded agree with the screen", s.dataState === "collapsed" && s.railExpanded === "false", JSON.stringify({ dataState: s.dataState, aria: s.railExpanded }));
    check("collapsed rail has no text (only icons)", s.railText === "", JSON.stringify(s.railText));
    check("rail shows the shark, the toggle, and New chat", (await p.locator("#sidebar-toggle-rail").isVisible()) && (await p.locator("#sidebar-new-chat-rail").isVisible()) && (await p.locator("#desktop-sidebar img").nth(1).isVisible()));
    check("focus moved to the rail's toggle", (await p.evaluate(() => document.activeElement?.id)) === "sidebar-toggle-rail");
    check("<html> still marked collapsed after React re-renders", s.htmlAttr === "closed", String(s.htmlAttr));
    await p.mouse.move(900, 600);
    await p.waitForTimeout(400);
    if (SAVE) await p.screenshot({ path: `${OUT}/desktop-44-sidebar-collapsed.png` });
    await p.locator("#sidebar-new-chat-rail").hover();
    await p.waitForTimeout(1000);
    const tip2 = (await p.locator('[data-slot="tooltip-content"]').innerText().catch(() => "")).trim();
    check('rail New chat tooltip says "New chat"', tip2 === "New chat", JSON.stringify(tip2));
    if (SAVE) await p.screenshot({ path: `${OUT}/desktop-44-tooltip-new-chat.png`, clip: { x: 0, y: 0, width: 520, height: 260 } });
    await p.mouse.move(900, 600);
    await p.waitForTimeout(300);

    // 3. Expand again.
    await p.locator("#sidebar-toggle-rail").click();
    for (let i = 0; i < 14; i++) {
      if (SAVE) frames.push(await p.screenshot({ scale: "css" }));
      overflow ||= (await ui(p)).overflowX;
      await p.waitForTimeout(25);
    }
    await waitSlide(p);
    s = await ui(p);
    check("click expands: back to 288px, chat column back to its width", s.asideWidth === 288 && s.mainWidth === openMain, `${s.asideWidth}px, main ${s.mainWidth}`);
    check("focus moved back to the full sidebar's toggle", (await p.evaluate(() => document.activeElement?.id)) === "sidebar-toggle-full");
    check("no horizontal scrollbar during either slide", !overflow);
    if (SAVE && frames.length) {
      const small = await Promise.all(frames.map((f) => sharp(f).resize({ width: 720 }).png().toBuffer()));
      await sharp(small, { join: { animated: true } }).gif({ delay: small.map(() => 50), loop: 0 }).toFile(`${OUT}/desktop-44-sidebar-slide.gif`);
    }

    // 4. The old shortcut does nothing now.
    await p.locator("textarea").focus();
    await p.keyboard.press("ControlOrMeta+Shift+KeyS");
    await p.waitForTimeout(400);
    check("Cmd/Ctrl+Shift+S no longer toggles the sidebar", (await ui(p)).asideWidth === 288);
    await ctx.close();
  }

  // 5. Keyboard: Tab to the toggle, Enter collapses, Space expands.
  {
    const { ctx, p } = await page();
    await p.goto(URL);
    await p.waitForLoadState("networkidle");
    let reached = false;
    for (let i = 0; i < 8 && !reached; i++) {
      await p.keyboard.press("Tab");
      reached = await p.evaluate(() => document.activeElement?.id === "sidebar-toggle-full");
    }
    check("Tab reaches the toggle", reached);
    await p.keyboard.press("Enter");
    await waitSlide(p);
    check("Enter collapses", (await ui(p)).asideWidth === 64);
    await p.keyboard.press("Space");
    await waitSlide(p);
    check("Space expands (focus was on the rail's toggle)", (await ui(p)).asideWidth === 288);

    // 6. Remembered after a refresh, with no slide at first paint.
    await p.keyboard.press("Enter");
    await waitSlide(p);
    await p.reload({ waitUntil: "domcontentloaded" });
    let s = await ui(p);
    check("after refresh: still collapsed at first paint, no transition", s.asideWidth === 64 && s.transition === "0s", `${s.asideWidth}px, transition ${s.transition}`);
    await p.waitForLoadState("networkidle");
    s = await ui(p);
    check("after refresh: React agrees (data-state, aria-expanded)", s.dataState === "collapsed" && s.railExpanded === "false", JSON.stringify({ dataState: s.dataState, aria: s.railExpanded }));
    await ctx.close();
  }

  // 7. Reduced motion: instant.
  {
    const { ctx, p } = await page({ reducedMotion: "reduce" });
    await p.goto(URL);
    await p.waitForLoadState("networkidle");
    await p.locator("#sidebar-toggle-full").click();
    await p.waitForTimeout(40);
    const s = await ui(p);
    check("reduced motion: collapses instantly, no transition", s.asideWidth === 64 && s.transition === "0s", `${s.asideWidth}px after 40ms, transition ${s.transition}`);
    await ctx.close();
  }

  // 8. Storage blocked, and a garbage stored value.
  for (const [label, init] of [
    ["storage blocked", () => Object.defineProperty(window, "localStorage", { get() { throw new Error("blocked"); } })],
    ["garbage stored value", () => { try { localStorage.setItem("csulb-sidebar", "???"); } catch {} }],
  ]) {
    const { ctx, p } = await page();
    await p.addInitScript(init);
    await p.goto(URL);
    await p.waitForLoadState("networkidle");
    const before = (await ui(p)).asideWidth;
    await p.locator("#sidebar-toggle-full").click();
    await waitSlide(p);
    check(`${label}: starts open, toggling works`, before === 288 && (await ui(p)).asideWidth === 64, `${before} -> ${(await ui(p)).asideWidth}`);
    await ctx.close();
  }

  // 9. Mobile unchanged: no sidebar or rail, the drawer still opens.
  {
    const { ctx, p } = await page({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await p.goto(URL);
    await p.waitForLoadState("networkidle");
    await p.waitForTimeout(600);
    if (SAVE) await p.screenshot({ path: `${OUT}/mobile-44-unchanged.png` });
    const s = await ui(p);
    check("mobile: no desktop sidebar or rail on screen", !s.asideWidth, `${s.asideWidth}px`);
    await p.getByRole("button", { name: "Browse services" }).click();
    await p.waitForTimeout(500);
    check("mobile: the menu drawer still opens", await p.getByRole("dialog").isVisible());
    await ctx.close();
  }
} finally {
  await browser.close();
}
check("no page errors in the console", errors.length === 0, errors.slice(0, 3).join(" | "));
if (failures) {
  console.log(`\n${failures} check(s) failed`);
  process.exit(1);
}
console.log("\nOK: the sidebar collapses to the icon rail and expands, on screen");
