import { poster } from "@/lib/og";
import { themes } from "@/lib/game";
export const dynamic = "force-dynamic";
export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return poster(themes.find((t) => t.slug === slug)?.title || "테마 대결");
}
