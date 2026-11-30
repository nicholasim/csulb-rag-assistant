"use client";

import { createContext, use, useCallback, useEffect, useEffectEvent, useRef, useState, type ReactNode, type RefObject } from "react";
import { usePathname, useRouter } from "next/navigation";
import { HistoryIcon, MenuIcon, PencilIcon, PlusIcon } from "lucide-react";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Button } from "@/components/ui/button";
import { Marker, MarkerContent, MarkerIcon } from "@/components/ui/marker";
import { Message, MessageContent } from "@/components/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { ChatMessage, ChatResponse, Stage } from "@/lib/rag";
import { deleteChat, saveChat, titleFor, type SavedChat, type SavedTurn } from "@/lib/chat-history";
import { AssistantMessage, type AssistantTurn } from "./assistant-message";
import { ChatInput } from "./chat-input";
import { CategoryList, SharkTile, Wordmark } from "./sidebar-nav";
import { Recents } from "./recents";
import { IconButtonWithTooltip, SidebarToggle, useSidebarOpen } from "./sidebar-toggle";
import { Welcome } from "./welcome";

type UserTurn = { id: string; role: "user"; content: string };
type Turn = UserTurn | AssistantTurn;

const FOOTER_NOTE = "Answers come only from official CSULB web pages. Don't enter personal information.";
// The app uses Long Beach State's mascot, so say plainly that it isn't an official service (Entry 30).
const PROJECT_NOTE = "Student class project. Not an official CSULB service.";

let nextId = 0;
const newId = () => `turn-${++nextId}`;
const newChatId = () => `chat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/**
 * Entry 45: what we save of a conversation in this browser: each question with its finished answer
 * (exactly as shown: sources, cards, buttons). Questions still loading, stopped, or that failed
 * aren't saved.
 */
function savedTurnsFrom(turns: Turn[]): SavedTurn[] {
  const saved: SavedTurn[] = [];
  turns.forEach((t, i) => {
    const next = turns[i + 1];
    if (t.role === "user" && next?.role === "assistant" && next.state === "done") {
      saved.push({ role: "user", content: t.content }, { role: "assistant", question: next.question, response: next.response });
    }
  });
  return saved;
}
const hasCrisis = (turns: Turn[]) => turns.some((t) => t.role === "assistant" && t.state === "done" && t.response.crisis);

/** What we send as "history" so follow-ups (like "graduation" after "How do I apply?") make sense. */
function historyFrom(turns: Turn[]): ChatMessage[] {
  return turns
    .flatMap((t): ChatMessage[] => {
      if (t.role === "user") return [{ role: "user", content: t.content }];
      if (t.state === "done") return [{ role: "assistant", content: t.response.answer }];
      return [];
    })
    .slice(-6);
}

/**
 * Read the progress stream: one JSON object per line. Stage lines go to onStage as they arrive;
 * the final line holds the reply ({ event: "result", data }) or a friendly error ({ event: "error" }).
 * Returns the reply object, or { error } like the plain JSON API, or null if the stream broke off.
 */
async function readStream(res: Response, onStage: (stage: Stage) => void) {
  const reader = res.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let buffered = "";
  let final: unknown = null;
  for (;;) {
    const { done, value } = await reader.read(); // throws if the student pressed Stop
    if (value) buffered += decoder.decode(value, { stream: true });
    let newline;
    while ((newline = buffered.indexOf("\n")) >= 0) {
      const line = buffered.slice(0, newline).trim();
      buffered = buffered.slice(newline + 1);
      if (!line) continue;
      const event = JSON.parse(line) as { event: string; data?: unknown; error?: unknown } & Stage;
      if (event.event === "stage") onStage(event.stage === "searching" ? { stage: "searching", pages: event.pages } : { stage: "reading", sections: event.sections });
      else if (event.event === "result") final = event.data;
      else if (event.event === "error") final = { error: event.error };
    }
    if (done) return final;
  }
}

/**
 * Ask the API. Resolves to a finished assistant turn (an answer or a friendly error),
 * or to null if the student pressed Stop (the request was cancelled).
 */
async function fetchAnswer(
  id: string,
  question: string,
  history: ChatMessage[],
  signal: AbortSignal,
  onStage: (stage: Stage) => void,
): Promise<AssistantTurn | null> {
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      // Ask for progress steps (Entry 29): the server sends each step as it starts, then the reply.
      headers: { "Content-Type": "application/json", Accept: "application/x-ndjson" },
      body: JSON.stringify({ question, history }),
      signal,
    });
    const data = res.headers.get("content-type")?.includes("application/x-ndjson")
      ? await readStream(res, onStage)
      : await res.json().catch(() => null); // a plain JSON reply still works
    if (res.ok && data?.answer) {
      return { id, role: "assistant", question, state: "done", response: data as ChatResponse };
    }
    const error = data?.error ?? { code: "server_error", message: "Something went wrong on our end. Please try again." };
    return { id, role: "assistant", question, state: "error", error };
  } catch {
    if (signal.aborted) return null; // stopped on purpose: not an error
    return {
      id,
      role: "assistant",
      question,
      state: "error",
      error: { code: "network_error", message: "We couldn't reach the assistant. Check your internet connection and try again." },
    };
  }
}

/**
 * Entry 47: the app shell (sidebar, mobile header and drawer) lives in the layout, so it and the
 * conversation survive moving between the chat ("/") and the topic pages ("/topics/…"). The chat
 * screen itself (ChatView) reads everything it needs from this context.
 */
type ChatContextValue = {
  pageCount: number;
  turns: Turn[];
  draft: string;
  setDraft: (value: string) => void;
  notice: string | null;
  setNotice: (value: string | null) => void;
  waiting: boolean;
  lastQuestionId: string | undefined;
  reopenedFrom: number | null;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  ask: (question: string) => void;
  retry: (turn: AssistantTurn) => void;
  stop: () => void;
  editQuestion: (turn: UserTurn) => void;
  startChat: (question: string) => void; // a new chat that asks this question (topic pages)
};
const ChatContext = createContext<ChatContextValue | null>(null);
export function useChat() {
  const value = use(ChatContext);
  if (!value) throw new Error("useChat must be used inside AppShell");
  return value;
}

export function AppShell({ pageCount, children }: { pageCount: number; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null); // small gray note under the box, e.g. "Stopped."
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const requestRef = useRef<AbortController | null>(null); // lets Stop cancel the request in flight
  const waiting = turns.some((t) => t.role === "assistant" && t.state === "loading");
  const lastQuestionId = turns.findLast((t) => t.role === "user")?.id;
  // Entry 45: the conversation's id in "Recents" (null until the first question), and when a
  // reopened chat was started (shown at the top, since its answers may be out of date).
  const [chatId, setChatId] = useState<string | null>(null);
  const chatStartRef = useRef(0);
  const savedAnswersRef = useRef(0); // how many answers this chat had when it was last saved or opened
  const [reopenedFrom, setReopenedFrom] = useState<number | null>(null);

  // Save after each finished answer (not on opening a chat, so opening doesn't move it to the top).
  // Never save a conversation that showed the crisis reply; if a saved one gets one, remove it.
  useEffect(() => {
    if (waiting || !chatId) return;
    if (hasCrisis(turns)) {
      deleteChat(chatId);
      return;
    }
    const savedTurns = savedTurnsFrom(turns);
    const answers = savedTurns.length / 2;
    if (answers === 0 || answers <= savedAnswersRef.current) {
      savedAnswersRef.current = answers;
      return;
    }
    savedAnswersRef.current = answers;
    const first = savedTurns[0] as Extract<SavedTurn, { role: "user" }>;
    saveChat({ id: chatId, title: titleFor(first.content), createdAt: chatStartRef.current, updatedAt: Date.now(), turns: savedTurns });
  }, [turns, waiting, chatId]);

  /** Put text in the question box and move the cursor to the end, ready to edit. */
  function putInBox(text: string) {
    setDraft(text);
    requestAnimationFrame(() => {
      const box = textareaRef.current;
      if (!box) return;
      box.focus();
      box.setSelectionRange(text.length, text.length);
    });
  }

  /** Send a request for an assistant turn; returns null if it was stopped. */
  async function request(id: string, question: string, history: ChatMessage[]) {
    const controller = new AbortController();
    requestRef.current = controller;
    // Each progress step the server sends is added to the loading turn, so the page can show it.
    const onStage = (stage: Stage) =>
      setTurns((t) => t.map((x) => (x.id === id && x.role === "assistant" && x.state === "loading" ? { ...x, stages: [...(x.stages ?? []), stage] } : x)));
    const finished = await fetchAnswer(id, question, history, controller.signal, onStage);
    if (requestRef.current === controller) requestRef.current = null;
    return finished;
  }

  async function ask(rawQuestion: string, { fresh = false }: { fresh?: boolean } = {}) {
    const question = rawQuestion.trim();
    if (!question || (waiting && !fresh)) return;
    // History is always rebuilt from what's on screen, so stopped or edited questions are never sent.
    // A fresh chat (Entry 47) starts with none, whatever was on screen a moment ago.
    const history = fresh ? [] : historyFrom(turns);
    const answerId = newId();
    if (!chatId || fresh) {
      setChatId(newChatId());
      chatStartRef.current = Date.now();
      savedAnswersRef.current = 0;
    }
    const added: Turn[] = [
      { id: newId(), role: "user", content: question },
      { id: answerId, role: "assistant", question, state: "loading" },
    ];
    setTurns((t) => (fresh ? added : [...t, ...added]));
    setDraft("");
    setNotice(null);
    const finished = await request(answerId, question, history);
    if (finished) setTurns((t) => t.map((turn) => (turn.id === answerId ? finished : turn)));
  }

  async function retry(turn: AssistantTurn) {
    if (waiting) return;
    // History = everything before the failed question.
    const index = turns.findIndex((t) => t.id === turn.id);
    const history = historyFrom(turns.slice(0, Math.max(0, index - 1)));
    setTurns((t) => t.map((x) => (x.id === turn.id ? { ...turn, state: "loading" } : x)));
    setNotice(null);
    const finished = await request(turn.id, turn.question, history);
    if (finished) setTurns((t) => t.map((x) => (x.id === turn.id ? finished : x)));
  }

  /**
   * Stop (button or Esc): cancel the request, remove the loading answer AND its question from
   * the chat, and put the question back in the box so the student can edit and resend it.
   */
  function stop() {
    const index = turns.findIndex((t) => t.role === "assistant" && t.state === "loading");
    if (index === -1) return;
    requestRef.current?.abort();
    requestRef.current = null;
    const loading = turns[index] as AssistantTurn;
    const questionIndex = turns[index - 1]?.role === "user" ? index - 1 : index;
    setTurns((t) => t.filter((_, i) => i < questionIndex || i > index));
    putInBox(loading.question);
    setNotice("Stopped. Your question is back in the box.");
  }

  // Esc stops a loading answer (only listens while something is loading).
  const onEscape = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === "Escape") stop();
  });
  useEffect(() => {
    if (!waiting) return;
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [waiting]);

  /** Edit: remove the most recent question and its answer, and put the question back in the box. */
  function editQuestion(turn: UserTurn) {
    if (waiting) return;
    const index = turns.findIndex((t) => t.id === turn.id);
    setTurns((t) => t.slice(0, index));
    setNotice(null);
    putInBox(turn.content);
  }

  // "New chat": cancel anything loading, clear the conversation, and go back to the welcome screen.
  function newChat() {
    requestRef.current?.abort();
    requestRef.current = null;
    setTurns([]);
    setDraft("");
    setNotice(null);
    setMenuOpen(false);
    setChatId(null);
    setReopenedFrom(null);
    savedAnswersRef.current = 0;
    if (pathname !== "/") router.push("/", { transitionTypes: ["nav-back"] });
  }

  // Entry 47: a question clicked on a topic page starts a new chat with it ("fresh": no history
  // from the chat that was open, and a new Recents entry).
  function startChat(question: string) {
    newChat();
    void ask(question, { fresh: true });
  }

  // Entry 45: reopen a saved chat exactly as it was (no requests); the student can keep asking.
  function openChat(chat: SavedChat) {
    requestRef.current?.abort();
    requestRef.current = null;
    setTurns(
      chat.turns.map((t): Turn =>
        t.role === "user"
          ? { id: newId(), role: "user", content: t.content }
          : { id: newId(), role: "assistant", question: t.question, state: "done", response: t.response },
      ),
    );
    setChatId(chat.id);
    chatStartRef.current = chat.createdAt;
    savedAnswersRef.current = chat.turns.length / 2;
    setReopenedFrom(chat.createdAt);
    setDraft("");
    setNotice(null);
    setMenuOpen(false);
    if (pathname !== "/") router.push("/", { transitionTypes: ["nav-back"] });
  }

  // A deleted chat that's open (or "Clear all") goes back to a new chat.
  function afterDelete(id: string | null) {
    if (id === null || id === chatId) newChat();
  }

  // Entries 43-44: after collapsing or expanding the sidebar, keep keyboard focus on the toggle that's
  // now visible (the one in the rail, or the one in the full sidebar's header). A hidden element
  // can't take focus, and the panel becomes visible a frame or two after the click, so try again
  // for a few frames until it does.
  const focusSidebarToggle = useCallback((open: boolean) => {
    const id = open ? "sidebar-toggle-full" : "sidebar-toggle-rail";
    let tries = 0;
    const tryFocus = () => {
      const el = document.getElementById(id);
      el?.focus();
      if (document.activeElement !== el && ++tries < 20) requestAnimationFrame(tryFocus);
    };
    requestAnimationFrame(tryFocus);
  }, []);
  const sidebarOpen = useSidebarOpen();


  return (
    <div className="flex h-dvh overflow-x-hidden bg-background">
      {/* Desktop sidebar (Entries 43-44). The toggle collapses it to a narrow icon rail; the width
          animates and the chat column widens to fill. The state is on <html data-sidebar="closed">
          (see sidebar-toggle.tsx); the sidebar-collapsed: / sidebar-animate: variants in
          app/globals.css match it. data-state is for tests and tools. */}
      <aside
        id="desktop-sidebar"
        aria-label="Sidebar"
        data-state={sidebarOpen ? "expanded" : "collapsed"}
        className="relative hidden w-72 shrink-0 overflow-hidden bg-sidebar text-sidebar-foreground ease-out lg:block sidebar-collapsed:w-16 sidebar-animate:transition-[width] sidebar-animate:duration-250"
      >
        {/* Full sidebar. When collapsed it fades and slides left, then becomes invisible (out of the
            Tab order). It's absolute (and so a positioned box): the category buttons' hidden
            screen-reader labels (sr-only) must be placed inside this scroll box, or they made the page
            183px taller than the window (Entry 26). */}
        <div className="absolute inset-y-0 left-0 flex w-72 flex-col gap-8 overflow-y-auto px-4 py-6 ease-out sidebar-collapsed:invisible sidebar-collapsed:-translate-x-4 sidebar-collapsed:opacity-0 sidebar-animate:transition-[opacity,translate,visibility] sidebar-animate:duration-200">
          <div className="flex flex-col gap-5 px-1">
            <div className="flex items-center justify-between gap-2">
              <Wordmark />
              <SidebarToggle id="sidebar-toggle-full" onToggled={focusSidebarToggle} />
            </div>
            <Button
              variant="outline"
              onClick={newChat}
              className="h-10 justify-start gap-2 border-sidebar-border bg-transparent px-3 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-sidebar-ring"
            >
              <PlusIcon data-icon="inline-start" className="text-gold" />
              New chat
            </Button>
          </div>
          {/* Entry 45: Recents (saved in this browser), then Browse by service; both collapsible. */}
          <div className="flex flex-col gap-6">
            <Recents idPrefix="desktop" currentId={chatId} onOpen={openChat} onDeleted={afterDelete} />
            <CategoryList idPrefix="desktop" />
          </div>
        </div>
        {/* Collapsed rail (Entry 44): only the shark, the toggle, and New chat as an icon. Invisible
            (and out of the Tab order) while the sidebar is open. */}
        <div className="absolute inset-y-0 left-0 invisible flex w-16 flex-col items-center gap-3 py-6 opacity-0 ease-out sidebar-collapsed:visible sidebar-collapsed:opacity-100 sidebar-animate:transition-[opacity,visibility] sidebar-animate:duration-200">
          <SharkTile />
          <SidebarToggle id="sidebar-toggle-rail" onToggled={focusSidebarToggle} />
          <IconButtonWithTooltip id="sidebar-new-chat-rail" label="New chat" icon={PlusIcon} onClick={newChat} className="text-gold hover:text-gold" />
        </div>
      </aside>

      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Mobile header with the slide-out menu */}
        <header className="flex items-center justify-between gap-3 bg-sidebar px-4 py-3 text-sidebar-foreground lg:hidden">
          <Wordmark />
          <div className="flex items-center gap-1">
            {turns.length > 0 && (
              <Button
                variant="ghost"
                size="icon"
                onClick={newChat}
                className="size-11 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
                aria-label="New chat"
              >
                <PlusIcon />
              </Button>
            )}
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-11 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
                    aria-label="Browse services"
                  />
                }
              >
                <MenuIcon />
              </SheetTrigger>
              <SheetContent side="left" className="w-80 gap-6 overflow-y-auto border-sidebar-border bg-sidebar p-4 text-sidebar-foreground">
                <SheetHeader className="p-1">
                  <SheetTitle className="sr-only">Browse services</SheetTitle>
                  <SheetDescription className="sr-only">Your recent chats, and topics to browse.</SheetDescription>
                  <Wordmark />
                </SheetHeader>
                <div className="flex flex-col gap-6">
                  <Recents idPrefix="mobile" currentId={chatId} onOpen={openChat} onDeleted={afterDelete} />
                  <CategoryList idPrefix="mobile" onNavigate={() => setMenuOpen(false)} />
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </header>

        <ChatContext value={{ pageCount, turns, draft, setDraft, notice, setNotice, waiting, lastQuestionId, reopenedFrom, textareaRef, ask, retry, stop, editQuestion, startChat }}>
          <main className="flex min-h-0 flex-1 flex-col">{children}</main>
        </ChatContext>
      </div>
    </div>
  );
}

/** The chat screen (the "/" page, Entry 47): the welcome screen or the conversation, and the question box. */
export function ChatView() {
  const { pageCount, turns, draft, setDraft, notice, setNotice, waiting, lastQuestionId, reopenedFrom, textareaRef, ask, retry, stop, editQuestion } = useChat();
  return (
    <div className="flex min-h-0 flex-1 flex-col">
          {turns.length === 0 ? (
            <div className="relative min-h-0 flex-1 overflow-y-auto">
              <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
                <Welcome onAsk={ask} pageCount={pageCount} />
              </div>
            </div>
          ) : (
            <MessageScrollerProvider autoScroll>
              <MessageScroller className="flex-1">
                <MessageScrollerViewport>
                  <MessageScrollerContent
                    className="mx-auto w-full max-w-3xl gap-8 px-4 py-6 sm:px-6 sm:py-8"
                    role="log"
                    aria-live="polite"
                    aria-label="Conversation"
                  >
                    {/* Entry 45: a reopened chat says when it's from, since answers may be out of date. */}
                    {reopenedFrom !== null && (
                      <Marker variant="separator" role="note" className="text-xs">
                        <MarkerIcon>
                          <HistoryIcon />
                        </MarkerIcon>
                        <MarkerContent>
                          From {new Date(reopenedFrom).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}. Answers may be out of date; ask again to check current information.
                        </MarkerContent>
                      </Marker>
                    )}
                    {turns.map((turn) => (
                      <MessageScrollerItem key={turn.id} messageId={turn.id} scrollAnchor={turn.role === "user"}>
                        {turn.role === "user" ? (
                          <Message align="end" className="group/question enter">
                            <MessageContent>
                              <span className="sr-only">You:</span>
                              {/* w-full: the bubble's max width (80%) must be measured against the whole
                                  chat column. When this row was only as wide as its text, 80% of "hello"
                                  was narrower than "hello" itself, so it broke mid-word ("he / llo"). */}
                              <div className="flex w-full min-w-0 items-center justify-end gap-1">
                                {/* Edit: only on the most recent question. Shows on hover with a mouse,
                                    always on touch screens, and whenever it has keyboard focus. */}
                                {turn.id === lastQuestionId && !waiting && (
                                  <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    onClick={() => editQuestion(turn)}
                                    aria-label="Edit this question"
                                    className="shrink-0 text-muted-foreground transition-opacity [@media(hover:hover)]:opacity-0 group-hover/question:opacity-100 focus-visible:opacity-100"
                                  >
                                    <PencilIcon />
                                  </Button>
                                )}
                                <Bubble variant="default" align="end">
                                  <BubbleContent className="rounded-2xl rounded-br-md px-4 py-2.5 text-[15px] leading-6 sm:text-base">
                                    {turn.content}
                                  </BubbleContent>
                                </Bubble>
                              </div>
                            </MessageContent>
                          </Message>
                        ) : (
                          <AssistantMessage
                            turn={turn}
                            onAsk={ask}
                            onRetry={retry}
                            isLatest={turn.id === turns[turns.length - 1]?.id}
                          />
                        )}
                      </MessageScrollerItem>
                    ))}
                  </MessageScrollerContent>
                </MessageScrollerViewport>
                <MessageScrollerButton />
              </MessageScroller>
            </MessageScrollerProvider>
          )}

          {/* Sticky question box + footer note */}
          <div className="border-t border-border bg-background">
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-2 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
              <ChatInput
                value={draft}
                onChange={(value) => {
                  setDraft(value);
                  setNotice(null);
                }}
                onSubmit={() => ask(draft)}
                waiting={waiting}
                onStop={stop}
                notice={notice}
                textareaRef={textareaRef}
              />
              <p className="text-center text-xs leading-5 text-muted-foreground">
                {FOOTER_NOTE} <span className="font-medium">{PROJECT_NOTE}</span>
              </p>
            </div>
          </div>
    </div>
  );
}
