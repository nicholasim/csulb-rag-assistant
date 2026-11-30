"use client";

import { useSyncExternalStore, type ComponentType, type ReactNode } from "react";
import { PanelLeftIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/**
 * Collapsible desktop sidebar (Entries 43-44). Open = the full sidebar; collapsed = a narrow icon
 * rail. The state is kept on <html data-sidebar="closed"> (set before the first paint by the
 * script in app/layout.tsx, so a refresh doesn't flash), and React reads it from there to render
 * data-state and aria-expanded. The choice is saved in localStorage (try/catch: storage can be
 * blocked, and then it lasts for this visit). Desktop only: mobile keeps its drawer.
 */
const STORAGE_KEY = "csulb-sidebar";
const EVENT = "csulb-sidebar-change";

function isOpen() {
  return document.documentElement.getAttribute("data-sidebar") !== "closed";
}
function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

export function toggleSidebar() {
  const root = document.documentElement;
  const nextOpen = !isOpen();
  // Turn on the slide only now (not on page load), so a saved "collapsed" doesn't animate on refresh.
  root.setAttribute("data-sidebar-ready", "");
  if (nextOpen) root.removeAttribute("data-sidebar");
  else root.setAttribute("data-sidebar", "closed");
  try {
    localStorage.setItem(STORAGE_KEY, nextOpen ? "open" : "closed");
  } catch {
    // Storage blocked: the sidebar still toggles for this visit.
  }
  window.dispatchEvent(new Event(EVENT));
  return nextOpen;
}

/** True while the desktop sidebar is open. The server always renders "open" (the default). */
export function useSidebarOpen() {
  return useSyncExternalStore(subscribe, isOpen, () => true);
}

/** An icon-only button with a tooltip to its right (over the light chat area, easy to read). */
export function IconButtonWithTooltip({
  label,
  icon: Icon,
  onClick,
  className,
  id,
  extra,
}: {
  label: string;
  icon: ComponentType;
  onClick: () => void;
  className?: string;
  id?: string;
  extra?: Record<string, string | boolean | undefined>;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            id={id}
            variant="ghost"
            size="icon"
            aria-label={label}
            onClick={onClick}
            className={cn(
              "size-9 text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-sidebar-ring",
              // shadcn's ghost button highlights aria-expanded="true"; keep the sidebar look (Entry 43).
              "aria-expanded:bg-transparent aria-expanded:text-sidebar-foreground/80 hover:aria-expanded:bg-sidebar-accent hover:aria-expanded:text-sidebar-foreground",
              className,
            )}
            {...extra}
          />
        }
      >
        <Icon />
      </TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

/** The "Toggle sidebar" button (in the full sidebar's header and at the top of the rail). */
export function SidebarToggle({ id, onToggled }: { id: string; onToggled?: (open: boolean) => void }): ReactNode {
  const open = useSidebarOpen();
  return (
    <IconButtonWithTooltip
      id={id}
      label="Toggle sidebar"
      icon={PanelLeftIcon}
      onClick={() => onToggled?.(toggleSidebar())}
      extra={{ "aria-expanded": open, "aria-controls": "desktop-sidebar" }}
    />
  );
}
