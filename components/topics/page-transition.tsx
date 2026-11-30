import { ViewTransition, type ReactNode } from "react";

/**
 * Entry 47: slide the main area left when going deeper (chat -> category -> subtopic, "nav-forward")
 * and right when going back ("nav-back"). Browser back/forward and other changes don't animate
 * (default "none"). Each page wraps itself (the Next.js guide: layouts persist, so enter/exit only
 * fire on pages). The CSS is in app/globals.css; with reduced motion there's no animation.
 */
const MAP = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" };

export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={MAP} exit={MAP} default="none">
      {children}
    </ViewTransition>
  );
}
