"use client";

import { MessageCircleQuestionIcon } from "lucide-react";
import { useChat } from "@/components/chat/chat-app";

/** Question buttons on a subtopic page: each starts a new chat with that question (Entry 47). */
export function TopicQuestions({ id, title, questions, quiet = false }: { id: string; title: string; questions: string[]; quiet?: boolean }) {
  const { startChat } = useChat();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-base font-semibold">
        {title}
      </h2>
      <ul className={quiet ? "flex flex-wrap gap-2" : "grid gap-2 sm:grid-cols-2"}>
        {questions.map((question) => (
          <li key={question} className={quiet ? "max-w-full" : undefined}>
            <button
              type="button"
              onClick={() => startChat(question)}
              className={
                quiet
                  ? "max-w-full rounded-full border border-border/70 px-3 py-1.5 text-left text-sm text-muted-foreground transition-colors hover:border-foreground/30 hover:bg-muted/50 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  : "flex h-full w-full items-start gap-2 rounded-lg border bg-background px-4 py-3 text-left text-[15px] leading-6 transition-colors hover:border-foreground/30 hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              }
            >
              {!quiet && <MessageCircleQuestionIcon aria-hidden className="mt-1 size-4 shrink-0 text-gold-ink" />}
              <span className="min-w-0 break-words">{question}</span>
              <span className="sr-only"> (starts a new chat)</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
