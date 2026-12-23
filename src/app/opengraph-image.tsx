import { poster } from "@/lib/og";
import type { Params } from "@/lib/meta";
export const dynamic = "force-dynamic";
export default async function Image() {
  return poster("누가 더 높을까?");
}
