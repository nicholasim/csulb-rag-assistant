/**
 * check-phone.ts: offline check of the phone number display format (Entry 48).
 *
 *   npm run check:phone
 *
 * Every real US number is shown as "(562) 985-4101"; tel: links stay digits only; anything that
 * isn't a 10-digit US number is left alone; and the contact safety check still runs first, on the
 * original digits.
 */
import { formatPhone, formatPhonesInAnswer, telHref } from "../lib/phone";

let failures = 0;
const check = (label: string, got: string, expected: string) => {
  const ok = got === expected;
  if (!ok) failures++;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${ok ? "" : `\n       got:      ${JSON.stringify(got)}\n       expected: ${JSON.stringify(expected)}`}`);
};

async function main() {
  // Formatted.
  check('"562.985.4101"', formatPhone("562.985.4101"), "(562) 985-4101");
  check('"562 985 4101"', formatPhone("562 985 4101"), "(562) 985-4101");
  check('"562-985-2038"', formatPhone("562-985-2038"), "(562) 985-2038");
  check('"(562) 985 5162"', formatPhone("(562) 985 5162"), "(562) 985-5162");
  check('"(562) 985-4151" (already right)', formatPhone("(562) 985-4151"), "(562) 985-4151");
  check('"+1 562-985-4101"', formatPhone("+1 562-985-4101"), "(562) 985-4101");
  check('"1-562-985-4101"', formatPhone("1-562-985-4101"), "(562) 985-4101");
  check("in a sentence, before a period", formatPhone("Call 562.985.4101."), "Call (562) 985-4101.");
  check("two numbers in one sentence", formatPhone("Call 562.985.4101 or 562.985.5471 [1]."), "Call (562) 985-4101 or (562) 985-5471 [1].");

  // Left alone.
  for (const text of ["$259", "Feb. 3, 2027", "988", "Text BEACH to 74-17-41", "985-5555", "2026-2027", "Room 226", "Brotman Hall 226", "12 units", "08/10/2026 to 01/09/2027", "ID 012345678", "123.456.7890", "1234567890"]) {
    check(`unchanged: "${text}"`, formatPhone(text), text);
  }

  // tel: links.
  check("telHref from a dotted number", telHref("562.985.4101"), "tel:+15629854101");
  check("telHref from +1", telHref("+1 (562) 985-4101"), "tel:+15629854101");

  // Whole answers (Markdown).
  check("a phone link: text formatted, address digits only", formatPhonesInAnswer("Call [562.985.4101](tel:5629854101) [1]."), "Call [(562) 985-4101](tel:+15629854101) [1].");
  check("a tel link with dashes and +1", formatPhonesInAnswer("[562-985-4001](tel:+1-562-985-4001)"), "[(562) 985-4001](tel:+15629854001)");
  const url = "See [the page](https://www.csulb.edu/sites/default/files/562.985.4101/form.pdf) or https://example.edu/562-985-4101 [1].";
  check("link addresses and bare URLs are never changed", formatPhonesInAnswer(url), url);
  check("bold text", formatPhonesInAnswer("**562.985.4101**"), "**(562) 985-4101**");

  // The crisis reply never goes through formatting, and would be unchanged even if it did.
  const { crisisReply } = await import("../lib/crisis");
  const crisis = crisisReply().answer;
  check("crisis reply keeps 74-17-41 and 988", String(/74-17-41/.test(crisis) && /\*\*988\*\*/.test(crisis)), "true");

  // Order: the safety check still sees the original digits and runs first.
  const { removeUnverifiedDetails } = await import("../lib/rag");
  const { loadChunks } = await import("../lib/knowledge");
  const uwc = loadChunks().filter((c) => c.id === "writing-center#5").map((chunk) => ({ chunk, score: 1 }));
  check("a real number (source '(562) 985 5162') is kept, then formatted", formatPhonesInAnswer(removeUnverifiedDetails("Call 562.985.5162 [1].", uwc)), "Call (562) 985-5162 [1].");
  check("a made-up number is still removed before formatting", formatPhonesInAnswer(removeUnverifiedDetails("Call 562.985.9999 [1].", uwc)), "Call (see the source page for contact details) [1].");

  if (failures) {
    console.log(`\n${failures} check(s) failed`);
    process.exit(1);
  }
  console.log("\nOK: phone numbers show as (562) 985-4101; tel: links are digits only; nothing else changes");
}
main();
