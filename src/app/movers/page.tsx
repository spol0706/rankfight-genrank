import Stage from "../stage";
import { meta } from "@/lib/meta";
export const metadata = meta(
  "주간 급상승",
  "4주 연속 기록을 바탕으로 지난주보다 순위가 더 오른 브랜드를 맞히세요.",
  "/movers",
);
export default function Page() {
  return <Stage mode="movers" />;
}
