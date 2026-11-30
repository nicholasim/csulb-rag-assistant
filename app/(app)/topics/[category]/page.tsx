import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryView } from "@/components/topics/topic-views";
import { PageTransition } from "@/components/topics/page-transition";
import { findCategory, TOPICS } from "@/lib/topics";

// Entry 47: every category page is built ahead of time; an unknown one is a 404 (notFound() below).
// (dynamicParams = false isn't allowed with cacheComponents, which this app uses.)
export function generateStaticParams() {
  return TOPICS.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/topics/[category]">): Promise<Metadata> {
  const { category } = await params;
  return { title: `${findCategory(category)?.name ?? "Topics"} · CSULB Services Assistant` };
}

export default async function CategoryPage({ params }: PageProps<"/topics/[category]">) {
  const { category: slug } = await params;
  const category = findCategory(slug);
  if (!category) notFound();
  return (
    <PageTransition>
      <CategoryView category={category} />
    </PageTransition>
  );
}
