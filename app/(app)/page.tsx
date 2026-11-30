import { ChatView } from "@/components/chat/chat-app";
import { PageTransition } from "@/components/topics/page-transition";

/** The chat (welcome screen or conversation). The sidebar and chat state are in app/(app)/layout.tsx. */
export default function Home() {
  return (
    <PageTransition>
      <ChatView />
    </PageTransition>
  );
}
