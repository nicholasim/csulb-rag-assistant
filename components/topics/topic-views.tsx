import Link from "next/link";
import { ArrowLeftIcon, ChevronRightIcon, ExternalLinkIcon } from "lucide-react";
import { WhoCanHelp } from "@/components/chat/assistant-message";
import type { Office } from "@/lib/directory";
import type { OfficialPage } from "@/lib/topic-pages";
import type { Category, Subtopic } from "@/lib/topics";
import { TopicQuestions } from "./topic-questions";

/**
 * Topic pages (Entry 47). Strict source rule: the only facts shown are page titles, official links
 * and last-checked dates (from our knowledge files) and the office card (lib/data/directory.json).
 * Names, icons and counts are navigation; no descriptions are written for these pages.
 */
const backLink =
  "inline-flex w-fit items-center gap-1.5 rounded-md px-2 py-1 -ml-2 text-sm text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

function Page({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-6 sm:px-6 sm:py-10">{children}</div>
    </div>
  );
}

function BackToChat() {
  return (
    <Link href="/" transitionTypes={["nav-back"]} className={backLink}>
      <ArrowLeftIcon aria-hidden className="size-4" />
      Back to chat
    </Link>
  );
}

function shortDate(isoDate: string) {
  return new Date(`${isoDate}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** /topics/<category>: the category's subtopics as cards. */
export function CategoryView({ category }: { category: Category }) {
  const Icon = category.icon;
  return (
    <Page>
      <BackToChat />
      <header className="flex items-center gap-3">
        <span aria-hidden className="flex size-11 items-center justify-center rounded-lg bg-gold/15 text-gold-ink">
          <Icon className="size-6" />
        </span>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{category.name}</h1>
      </header>
      <ul className="grid gap-3 sm:grid-cols-2" aria-label={`${category.name} topics`}>
        {category.subtopics.map((s) => {
          const SubIcon = s.icon;
          return (
            <li key={s.slug}>
              <Link
                href={`/topics/${category.slug}/${s.slug}`}
                transitionTypes={["nav-forward"]}
                className="group flex h-full items-center gap-3 rounded-xl border bg-background p-4 transition-colors hover:border-foreground/30 hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <SubIcon aria-hidden className="size-5 shrink-0 text-gold-ink" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-medium">{s.name}</span>
                  <span className="text-sm text-muted-foreground">
                    {s.pages.length} official page{s.pages.length === 1 ? "" : "s"}
                  </span>
                </span>
                <ChevronRightIcon aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          );
        })}
      </ul>
    </Page>
  );
}

/** /topics/<category>/<subtopic>: who can help, the official pages, and questions to ask. */
export function SubtopicView({ category, subtopic, office, pages }: { category: Category; subtopic: Subtopic; office: Office | null; pages: OfficialPage[] }) {
  const Icon = subtopic.icon;
  return (
    <Page>
      <div className="flex flex-col gap-3">
        <BackToChat />
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
            <li>
              <Link href={`/topics/${category.slug}`} transitionTypes={["nav-back"]} className="rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
                {category.name}
              </Link>
            </li>
            <li aria-hidden>
              <ChevronRightIcon className="size-3.5" />
            </li>
            <li aria-current="page" className="text-foreground">
              {subtopic.name}
            </li>
          </ol>
        </nav>
      </div>
      <header className="flex items-center gap-3">
        <span aria-hidden className="flex size-11 items-center justify-center rounded-lg bg-gold/15 text-gold-ink">
          <Icon className="size-6" />
        </span>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{subtopic.name}</h1>
      </header>

      {office && <WhoCanHelp office={subtopic.hideOfficeDescription ? { ...office, description: "" } : office} heading="h2" />}

      <section aria-labelledby="official-pages" className="flex flex-col gap-3">
        <h2 id="official-pages" className="text-base font-semibold">
          Official pages
        </h2>
        <ul className="flex flex-col divide-y rounded-xl border">
          {pages.map((p) => (
            <li key={p.slug}>
              <a href={p.url} target="_blank" rel="noreferrer" className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="font-medium break-words">{p.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {new URL(p.url).hostname.replace(/^www\./, "")}
                    {p.checked && ` · checked ${shortDate(p.checked)}`}
                  </span>
                </span>
                <ExternalLinkIcon aria-hidden className="mt-1 size-4 shrink-0 text-muted-foreground" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <TopicQuestions id="common-questions" title="Common questions" questions={subtopic.questions} />
      <TopicQuestions id="also-ask" title="You can also ask" questions={subtopic.alsoAsk} quiet />
    </Page>
  );
}
