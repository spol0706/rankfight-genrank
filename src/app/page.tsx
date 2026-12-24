import { Mentions } from "./mentions";
import { catalog, weather, enrich } from "@/lib/winter";
import { cities } from "@/lib/battery-model";
import { original } from "@/lib/game";
import { Clock } from "./winter";
export const metadata = {
  title: "배터리 1%의 배신 — 오늘 기온으로 계산하는 겨울 외출 방전 시계",
};
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ city?: string; c?: string; id?: string }>;
}) {
  const { city, c, id } = await searchParams,
    slug =
      city && Object.hasOwn(cities, city)
        ? (city as keyof typeof cities)
        : "seoul";
  const [data, w] = await Promise.all([catalog(c), weather(slug)]);
  const { rows, tabs, tab, week, issue, warning } = data;
  return (
    <>
      <Clock key={slug + c} city={slug} weather={w} data={data} id={id} />
      <h2>AI 추천 기기와 브랜드</h2>
      {(issue || warning) && (
        <p>
          {issue || warning} <a href="">다시 시도</a>
        </p>
      )}
      {!rows.length && <p>공개 순위가 없습니다.</p>}
      {rows.map((r) => (
        <article key={r.id}>
          <a href={"/device/" + encodeURIComponent(r.id)}>
            {r.rank}위　{r.name} →
          </a>
          <b>{r.score.toFixed(1)}점</b>
          <small>
            AI 언급 / 시행 · 최근 4주　
            {r.counts ?? (
              <Mentions
                lookup={async () => {
                  "use server";
                  return (
                    (await enrich(r, week, true)).counts ??
                    "해당 주차 자료 없음 또는 조회 제한"
                  );
                }}
              />
            )}
          </small>
          <small>
            측정 주차 {week} ·{" "}
            <a href={original("e", r.slug)}>GenRank 원문 ↗</a>
          </small>
        </article>
      ))}
      <h2>우리 동네 기온</h2>
      {Object.entries(cities).map(([s, [n]]) => (
        <a className="chip" key={s} href={"/city/" + s}>
          {n} ↗
        </a>
      ))}
    </>
  );
}
