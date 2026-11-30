import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SubtopicView } from "@/components/topics/topic-views";
import { PageTransition } from "@/components/topics/page-transition";
import { subtopicFacts } from "@/lib/topic-pages";
import { findSubtopic, TOPICS } from "@/lib/topics";

// Entry 47: every subtopic page is built ahead of time from our sources; an unknown one is a 404
// (notFound() below). (dynamicParams = false isn't allowed with cacheComponents, which this app uses.)
export function generateStaticParams() {
  return TOPICS.flatMap((c) => c.subtopics.map((s) => ({ category: c.slug, subtopic: s.slug })));
}

export async function generateMetadata({ params }: PageProps<"/topics/[category]/[subtopic]">): Promise<Metadata> {
  const { category, subtopic } = await params;
  return { title: `${findSubtopic(category, subtopic)?.name ?? "Topics"} · CSULB Services Assistant` };
}

export default async function SubtopicPage({ params }: PageProps<"/topics/[category]/[subtopic]">) {
  const { category, subtopic } = await params;
  const facts = subtopicFacts(category, subtopic);
  if (!facts) notFound();
  return (
    <PageTransition>
      <SubtopicView {...facts} />
    </PageTransition>
  );
}
