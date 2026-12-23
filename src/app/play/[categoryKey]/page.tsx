import { meta, Params } from "@/lib/meta";
import { edition, ranking } from "@/lib/data";
import { original, pairs, seeded } from "@/lib/game";
import { Problem } from "../../problem";
import { reason } from "@/lib/genrank-cache";
import Stage from "../../stage";
export async function generateMetadata({ params }: Params) {
  const key = (await params).categoryKey;
  const name =
    (await edition()).cats.find((c) => c.key === key)?.name_ko || "카테고리";
  return meta(
    name + " 1:1 대결",
    name + " 분야의 AI 추천 순위를 예측하고 연승에 도전하세요.",
    "/play/" + encodeURIComponent(key),
  );
}
export default async function Page({
  params,
  searchParams,
}: Params & { searchParams: Promise<{ match?: string }> }) {
  const key = (await params).categoryKey;
  return (
    <Stage mode="play" category={key} match={(await searchParams).match} />
  );
}
