import { notFound } from "next/navigation";
import { ChapterView } from "@/components/journal/ChapterView";
import { CHAPTERS, bySlug } from "@/lib/chapters";
export default async function Section({ params }: { params: Promise<{ section: string }> }) {
  const c = bySlug((await params).section); if (!c) notFound();
  return <ChapterView chapter={c} />;
}
