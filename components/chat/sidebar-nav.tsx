"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TOPICS } from "@/lib/topics";
import { SidebarSection } from "./recents";

/**
 * The Long Beach State shark (head crop: the full body is too small to read at this size, Entry 30),
 * on a gold tile so its black outline stays visible on the dark sidebar. Used in the Wordmark and,
 * alone, at the top of the collapsed sidebar rail (Entry 44).
 */
export function SharkTile() {
  return (
    <div aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-md bg-gold">
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny pre-sized PNGs with our own 1x/2x/3x files */}
      <img
        src="/brand/shark-main-head-32.png"
        srcSet="/brand/shark-main-head-32.png 1x, /brand/shark-main-head-64.png 2x, /brand/shark-main-head-96.png 3x"
        alt=""
        width={30}
        height={30}
        className="size-[30px]"
      />
    </div>
  );
}

/** Wordmark shown at the top of the sidebar (and in the mobile header). */
export function Wordmark() {
  return (
    <div className="flex items-center gap-3">
      <SharkTile />
      <div className="flex flex-col leading-tight">
        <span className="text-sm font-semibold">CSULB Services</span>
        <span className="text-sm text-sidebar-foreground/70">Student assistant</span>
      </div>
    </div>
  );
}

/**
 * "Browse by service" (Entry 47): only the 9 main categories, each opening its topic page
 * (/topics/<category>). Nothing is sent to the assistant. The open category is highlighted.
 */
export function CategoryList({ idPrefix, onNavigate }: { idPrefix: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <SidebarSection name="browse" label="Browse by service" idPrefix={idPrefix}>
      <nav aria-label="Service categories" className="pt-1">
        <ul className="flex flex-col gap-0.5">
          {TOPICS.map(({ slug, name, icon: Icon }) => {
            const href = `/topics/${slug}`;
            const current = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <li key={slug}>
                <Link
                  href={href}
                  transitionTypes={["nav-forward"]}
                  onClick={onNavigate}
                  aria-current={current ? "page" : undefined}
                  className="flex min-h-10 w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-medium"
                >
                  <Icon aria-hidden className="size-4 shrink-0 text-gold" />
                  <span>{name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </SidebarSection>
  );
}
