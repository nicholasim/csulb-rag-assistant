/**
 * phone.ts: show every US phone number the same way, "(562) 985-4101" (Entry 48). Safe in the browser.
 *
 * Display only: the knowledge files and lib/data/directory.json keep each number exactly as the
 * official page wrote it ("562.985.4101", "(562) 985 5162"), and the contact safety check
 * (removeUnverifiedDetails in lib/rag.ts) compares digits before anything is reformatted.
 *
 * Only real 10-digit US numbers with separators are touched (optional +1 or 1 in front; area code
 * and exchange start with 2-9). Prices, dates, "988", "74-17-41", 7-digit numbers like "985-5555",
 * year ranges and room numbers are left alone.
 */
const US_PHONE = /(?<![\w+$.-])(?:\+?1[\s.-]?)?(?:\((\d{3})\)\s?|(\d{3})[\s.-])(\d{3})[\s.-](\d{4})(?![\w-]|\.\d)/g;

const isRealUsNumber = (area: string, exchange: string) => /^[2-9]/.test(area) && /^[2-9]/.test(exchange);

/** Every US phone number in a piece of text, written as "(AAA) BBB-CCCC". */
export function formatPhone(text: string) {
  return text.replace(US_PHONE, (match, parenArea: string | undefined, plainArea: string | undefined, exchange: string, line: string) => {
    const area = parenArea ?? plainArea ?? "";
    return isRealUsNumber(area, exchange) ? `(${area}) ${exchange}-${line}` : match;
  });
}

/** A tel: link with digits only, "tel:+15629854101", so tapping to call works everywhere. */
export function telHref(phone: string) {
  const digits = phone.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  return `tel:+1${digits}`;
}

/**
 * The same for a whole answer (Markdown): numbers in the text and in link text are reformatted,
 * tel: link addresses become "tel:+1XXXXXXXXXX", and every other link address or bare URL is left
 * exactly as it was.
 */
export function formatPhonesInAnswer(markdown: string) {
  return markdown
    .split(/(\]\([^)]*\)|https?:\/\/[^\s)\]]+)/)
    .map((part) => {
      if (part.startsWith("](tel:")) return `](${telHref(part.slice(6, -1))})`;
      if (part.startsWith("](") || /^https?:\/\//.test(part)) return part;
      return formatPhone(part);
    })
    .join("");
}
