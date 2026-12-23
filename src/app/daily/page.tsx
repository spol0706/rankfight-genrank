import Stage from "../stage";
import { meta } from "@/lib/meta";
export const metadata = meta(
  "오늘의 5문제",
  "매일 같은 다섯 대결을 풀고 친구들과 점수를 공유하세요.",
  "/daily",
);
export default function Page() {
  return <Stage mode="daily" />;
}
