import { poster } from "@/lib/og";
import { profile } from "@/lib/research";
export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return poster((await profile((await params).id)).entity.name + " 방전 시계");
}
