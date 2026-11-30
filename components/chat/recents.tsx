"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ChevronDownIcon, EllipsisIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { clearChats, deleteChat, useChats, type SavedChat } from "@/lib/chat-history";
import { cn } from "@/lib/utils";

/**
 * Collapsible sidebar sections (Entry 45): "Recents" and "Browse by service". Whether each is
 * collapsed is saved in localStorage and mirrored on <html data-recents="collapsed"> /
 * <html data-browse="collapsed"> (set before the first paint by the script in app/layout.tsx), so
 * a collapsed section doesn't flash open on refresh. Default: both expanded.
 */
export type SectionName = "recents" | "browse";
const SECTIONS_KEY = "csulb-sidebar-sections";
const SECTIONS_EVENT = "csulb-sidebar-sections-change";

function isSectionOpen(name: SectionName) {
  return document.documentElement.getAttribute(`data-${name}`) !== "collapsed";
}
function subscribeSections(onChange: () => void) {
  window.addEventListener(SECTIONS_EVENT, onChange);
  return () => window.removeEventListener(SECTIONS_EVENT, onChange);
}
function toggleSection(name: SectionName) {
  const root = document.documentElement;
  if (isSectionOpen(name)) root.setAttribute(`data-${name}`, "collapsed");
  else root.removeAttribute(`data-${name}`);
  try {
    localStorage.setItem(SECTIONS_KEY, JSON.stringify({ recents: isSectionOpen("recents"), browse: isSectionOpen("browse") }));
  } catch {
    // Storage blocked: it still toggles for this visit.
  }
  window.dispatchEvent(new Event(SECTIONS_EVENT));
}
function useSectionOpen(name: SectionName) {
  return useSyncExternalStore(subscribeSections, () => isSectionOpen(name), () => true);
}

// The collapse styles key off the <html> attribute (so the first paint is right before React runs).
const BODY_CLASS: Record<SectionName, string> = {
  recents: "[html[data-recents=collapsed]_&]:grid-rows-[0fr] [html[data-recents=collapsed]_&]:opacity-0",
  browse: "[html[data-browse=collapsed]_&]:grid-rows-[0fr] [html[data-browse=collapsed]_&]:opacity-0",
};
const CHEVRON_CLASS: Record<SectionName, string> = {
  recents: "[html[data-recents=collapsed]_&]:-rotate-90",
  browse: "[html[data-browse=collapsed]_&]:-rotate-90",
};

/** A sidebar section with a small gray header button (chevron) that collapses its contents. */
export function SidebarSection({
  name,
  label,
  idPrefix,
  action,
  children,
}: {
  name: SectionName;
  label: string;
  idPrefix: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const open = useSectionOpen(name);
  const bodyId = `${idPrefix}-${name}-body`;
  return (
    <section className="flex flex-col gap-1" data-section={name}>
      <div className="flex items-center justify-between gap-1 pr-1">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => toggleSection(name)}
          className="flex min-h-8 items-center gap-1 rounded-md px-3 text-xs font-medium text-sidebar-foreground/70 transition-colors hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none"
        >
          {label}
          <ChevronDownIcon aria-hidden className={cn("size-3.5 transition-transform duration-200 motion-reduce:transition-none", CHEVRON_CLASS[name])} />
        </button>
        {action}
      </div>
      {/* grid-rows 1fr -> 0fr animates the height smoothly; inert takes it out of the Tab order. */}
      <div
        id={bodyId}
        inert={!open}
        className={cn("grid grid-rows-[1fr] transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none", BODY_CLASS[name])}
      >
        {/* relative: the category buttons' hidden screen-reader labels (sr-only, position: absolute)
            must be clipped here too. Without it they kept the sidebar 1361px tall when collapsed, so it
            scrolled and hid the logo and New chat (Entry 45; same cause as Entry 26). */}
        <div className="relative min-h-0 overflow-hidden">{children}</div>
      </div>
    </section>
  );
}

const rowButton =
  "flex min-h-9 w-full items-center rounded-md px-3 text-left text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none";
const smallButton = "h-7 px-2 text-xs";

/** An inline "Are you sure?" (no browser confirm() dialog). Escape cancels. */
function InlineConfirm({ text, confirmLabel, onConfirm, onCancel }: { text: string; confirmLabel: string; onConfirm: () => void; onCancel: () => void }) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => cancelRef.current?.focus(), []);
  return (
    <div
      role="group"
      aria-label={text}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
      className="flex flex-col gap-2 rounded-md bg-sidebar-accent px-3 py-2 text-sm text-sidebar-foreground"
    >
      <span>{text}</span>
      <div className="flex gap-2">
        <Button size="sm" variant="destructive" className={smallButton} onClick={onConfirm}>
          {confirmLabel}
        </Button>
        <Button ref={cancelRef} size="sm" variant="ghost" className={cn(smallButton, "text-sidebar-foreground hover:bg-sidebar/40 hover:text-sidebar-foreground")} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

/** The "…" button that opens a small menu (Base UI menu: Tab, Enter, Space, arrows, Escape). */
function MoreMenu({ label, itemLabel, onSelect, className }: { label: string; itemLabel: string; onSelect: () => void; className?: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label={label}
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-md text-sidebar-foreground/70 transition-colors hover:bg-sidebar/50 hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none data-popup-open:text-sidebar-foreground",
              className,
            )}
          />
        }
      >
        <EllipsisIcon aria-hidden className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="bottom" align="start" className="w-auto min-w-40">
        <DropdownMenuItem variant="destructive" onClick={onSelect}>
          <Trash2Icon aria-hidden />
          {itemLabel}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** "Recents": the conversations saved in this browser, newest first. */
export function Recents({
  idPrefix,
  currentId,
  onOpen,
  onDeleted,
}: {
  idPrefix: string;
  currentId: string | null;
  onOpen: (chat: SavedChat) => void;
  onDeleted: (id: string | null) => void; // null = all cleared
}) {
  const chats = useChats();
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const clearAction =
    chats.length > 0 ? (
      <MoreMenu label="More options for Recents" itemLabel="Clear all history" onSelect={() => setConfirmClear(true)} />
    ) : null;

  return (
    <SidebarSection name="recents" label="Recents" idPrefix={idPrefix} action={clearAction}>
      <div className="flex flex-col gap-1">
        {confirmClear && (
          <InlineConfirm
            text={`Clear all ${chats.length} chat${chats.length === 1 ? "" : "s"}?`}
            confirmLabel="Clear"
            onConfirm={() => {
              clearChats();
              setConfirmClear(false);
              onDeleted(null);
            }}
            onCancel={() => setConfirmClear(false)}
          />
        )}
        {chats.length === 0 ? (
          <p className="px-3 py-1 text-sm text-sidebar-foreground/60">No chats yet. Your questions will show up here.</p>
        ) : (
          <ul className="flex flex-col gap-0.5" aria-label="Recent chats">
            {chats.map((chat) =>
              confirmDelete === chat.id ? (
                <li key={chat.id}>
                  <InlineConfirm
                    text="Delete this chat?"
                    confirmLabel="Delete"
                    onConfirm={() => {
                      deleteChat(chat.id);
                      setConfirmDelete(null);
                      onDeleted(chat.id);
                    }}
                    onCancel={() => setConfirmDelete(null)}
                  />
                </li>
              ) : (
                <li key={chat.id} className="group/row relative">
                  <button
                    type="button"
                    onClick={() => onOpen(chat)}
                    aria-current={chat.id === currentId ? "page" : undefined}
                    title={chat.title}
                    className={cn(rowButton, "pr-10 aria-[current=page]:bg-sidebar-accent")}
                  >
                    <span className="truncate">{chat.title}</span>
                  </button>
                  {/* With a mouse: shown on hover, on keyboard focus, for the open chat, and while its
                      menu is open. On touch screens (no hover) it's always shown. */}
                  <MoreMenu
                    label={`More options for ${chat.title}`}
                    itemLabel="Delete"
                    onSelect={() => setConfirmDelete(chat.id)}
                    className={cn(
                      "absolute top-1/2 right-1.5 -translate-y-1/2 [@media(hover:hover)]:opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100",
                      chat.id === currentId && "opacity-100",
                    )}
                  />
                </li>
              ),
            )}
          </ul>
        )}
        <p className="px-3 pt-1 text-xs text-sidebar-foreground/50">Saved only in this browser.</p>
      </div>
    </SidebarSection>
  );
}
