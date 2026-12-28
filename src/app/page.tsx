import { Facts } from "./facts";
import { catalog, weather } from "@/lib/winter";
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
      <Clock
        initialTime={Date.now()}
        key={slug + c}
        city={slug}
        weather={w}
        data={data}
        id={id}
      />
      {(id || rows[0]?.id) && (
        <Facts id={id || rows[0].id} week={week} rows={rows} />
      )}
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
            {r.counts ?? <a href={"/device/" + r.id}>상세 근거 →</a>}
          </small>
          <small>
            측정 주차 {week} ·{" "}
            <a href={original("e", r.slug)} target="_blank" rel="noopener noreferrer">GenRank 원문 ↗</a>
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
