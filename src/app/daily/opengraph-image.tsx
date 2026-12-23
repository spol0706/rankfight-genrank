import { poster } from "@/lib/og";
import type { Params } from "@/lib/meta";
export const dynamic = "force-dynamic";
export default async function Image() {
  return poster("오늘의 5문제");
}
