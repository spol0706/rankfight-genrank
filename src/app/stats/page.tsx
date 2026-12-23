import { Discover } from "../discover";
import { StatsPage } from "../records";
import { today } from "@/lib/data";
import { meta } from "@/lib/meta";
export const metadata = meta(
  "내 전적",
  "최근 7일의 데일리와 테마별 정답률, 티어를 확인하세요.",
  "/stats",
);
export default function Page() {
  return (
    <>
      <StatsPage day={today()} />
      <Discover />
    </>
  );
}
