import { poster } from "@/lib/og";
import { answer } from "@/lib/research";
export const dynamic = "force-dynamic";
export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const name = await answer((await params).slug)
    .then((d) => d.question.text)
    .catch(() => "AI 추천 기록");
  return poster(name.length > 32 ? name.slice(0, 31) + "…" : name);
}
