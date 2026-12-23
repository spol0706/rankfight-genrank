import { poster } from "@/lib/og";
import type { Params } from "@/lib/meta";
export const dynamic = "force-dynamic";
export default async function Image({ params }: Params) {
  return poster("1:1 대결", (await params).categoryKey);
}
