import Stage from "../stage";
import { meta } from "@/lib/meta";
export const metadata = meta(
  "무한 연승",
  "틀릴 때까지 AI 추천 순위를 맞히고 최고 연승을 기록하세요.",
  "/endless",
);
export default function Page() {
  return <Stage mode="endless" />;
}
