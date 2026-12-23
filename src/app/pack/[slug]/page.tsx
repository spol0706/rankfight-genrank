import Stage from "../../stage";
import { themes } from "@/lib/game";
import { meta } from "@/lib/meta";
import { notFound } from "next/navigation";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const title = themes.find((t) => t.slug === slug)?.title || "테마";
  return meta(
    title + " 대결",
    title + " 분야 브랜드의 AI 추천 순위를 맞혀 보세요.",
    "/pack/" + slug,
  );
}
export default async function Page({ params }: Props) {
  const { slug } = await params;
  if (!themes.some((t) => t.slug === slug)) notFound();
  return <Stage mode="pack" slug={slug} />;
}
