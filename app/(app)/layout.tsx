import { AppShell } from "@/components/chat/chat-app";
import { knowledgePageCount } from "@/lib/knowledge";

/**
 * Entry 47: the app shell (sidebar, mobile header and drawer, the chat's state) is a layout, so it
 * stays in place while the main area changes between the chat ("/") and the topic pages
 * ("/topics/…"), and the conversation survives the trip.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  // The number of pages in the knowledge base for the welcome screen ("Searches 151 official CSULB pages").
  return <AppShell pageCount={knowledgePageCount()}>{children}</AppShell>;
}
