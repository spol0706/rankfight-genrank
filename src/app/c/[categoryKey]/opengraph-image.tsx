import { poster } from "@/lib/og";
import type { Params } from "@/lib/meta";
export const dynamic = "force-dynamic";
export default async function Image({ params }: Params) {
  return poster("대결 기록", (await params).categoryKey);
}
