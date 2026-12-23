import { poster } from "@/lib/og";
import { profile } from "@/lib/research";
export const dynamic = "force-dynamic";
export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const name = await profile((await params).id)
    .then((d) => d.entity.name)
    .catch(() => "AI 추천 기록");
  return poster(name.length > 32 ? name.slice(0, 31) + "…" : name);
}
