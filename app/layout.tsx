import type { Metadata, Viewport } from "next";
import { Public_Sans } from "next/font/google";
import "./globals.css";

// Public Sans: a plain, highly readable typeface made for public-service websites.
const publicSans = Public_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CSULB Services Assistant",
  description:
    "Ask questions about CSULB student services. Answers come only from official CSULB web pages, with sources.",
  // A student class project that uses Long Beach State's mascot: keep it out of search results so it
  // isn't mistaken for an official CSULB service (Entry 30).
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#000000",
};

// Entry 43: the desktop sidebar's open/hidden choice is saved in localStorage. This tiny script runs
// before the first paint and marks <html> when it was hidden, so a refresh doesn't flash the sidebar
// open and then close it (Next.js guide: preventing flash before hydration). try/catch: storage can
// be blocked (private windows); then the sidebar simply starts open.
// Entry 45: the same for the collapsible "Recents" and "Browse by service" sections.
const SIDEBAR_SCRIPT = `(function(){var d=document.documentElement;try{if(localStorage.getItem("csulb-sidebar")==="closed")d.setAttribute("data-sidebar","closed")}catch(e){}try{var s=JSON.parse(localStorage.getItem("csulb-sidebar-sections")||"{}");if(s&&s.recents===false)d.setAttribute("data-recents","collapsed");if(s&&s.browse===false)d.setAttribute("data-browse","collapsed")}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the script above may add data-sidebar before React hydrates.
    <html lang="en" className={`${publicSans.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SIDEBAR_SCRIPT }} />
      </head>
      <body className="h-full">{children}</body>
    </html>
  );
}
