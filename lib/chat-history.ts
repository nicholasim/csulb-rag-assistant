"use client";

/**
 * chat-history.ts: "Recents" (Entry 45). Conversations are saved ONLY in the student's own browser
 * (localStorage): no accounts, no server, nothing sent anywhere. Every read and write is wrapped in
 * try/catch: if storage is blocked (private windows) or full, the app still works and simply
 * doesn't save. Conversations that showed the crisis reply are never saved (see chat-app.tsx).
 */
import { useSyncExternalStore } from "react";
import type { ChatResponse } from "./rag";

export const MAX_CHATS = 30;
const KEY = "csulb-chats-v1";
const EVENT = "csulb-chats-change";
const TITLE_CHARS = 80;

/** What we keep of a conversation: the questions and the finished answers, as they were shown. */
export type SavedTurn = { role: "user"; content: string } | { role: "assistant"; question: string; response: ChatResponse };
export type SavedChat = { id: string; title: string; createdAt: number; updatedAt: number; turns: SavedTurn[] };

/** The chat's title: the student's first question, on one line, shortened. */
export function titleFor(question: string) {
  const oneLine = question.replace(/\s+/g, " ").trim();
  return oneLine.length > TITLE_CHARS ? `${oneLine.slice(0, TITLE_CHARS - 1).trimEnd()}…` : oneLine;
}

function isSavedChat(x: unknown): x is SavedChat {
  const c = x as SavedChat;
  return (
    !!c && typeof c.id === "string" && typeof c.title === "string" && typeof c.createdAt === "number" &&
    typeof c.updatedAt === "number" && Array.isArray(c.turns) &&
    c.turns.every((t) => (t?.role === "user" && typeof t.content === "string") || (t?.role === "assistant" && typeof t.question === "string" && typeof t.response?.answer === "string"))
  );
}

// The list is cached so useSyncExternalStore gets the same array until something changes.
let cache: SavedChat[] | null = null;

function read(): SavedChat[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isSavedChat).sort((a, b) => b.updatedAt - a.updatedAt) : [];
  } catch {
    return []; // blocked storage or garbage: no history, no error
  }
}

/** Write the list (newest first, at most MAX_CHATS). If storage is full, drop the oldest and try once more. */
function write(chats: SavedChat[]) {
  let list = [...chats].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_CHATS);
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
      cache = list;
      break;
    } catch {
      if (list.length <= 1) break; // blocked, or one chat is too big: give up quietly
      list = list.slice(0, -1);
    }
  }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
}

export function loadChats(): SavedChat[] {
  if (!cache) cache = read();
  return cache;
}

export function saveChat(chat: SavedChat) {
  write([chat, ...read().filter((c) => c.id !== chat.id)]);
}

export function deleteChat(id: string) {
  write(read().filter((c) => c.id !== id));
}

export function clearChats() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
  cache = [];
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  const refresh = () => {
    cache = read();
    onChange();
  };
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", refresh); // another tab changed it
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", refresh);
  };
}
const EMPTY: SavedChat[] = [];

/** The saved chats, newest first. The server (and the first render) sees none. */
export function useChats() {
  return useSyncExternalStore(subscribe, loadChats, () => EMPTY);
}
