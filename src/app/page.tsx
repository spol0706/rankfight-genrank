import {
  ArrowUpRight,
  CalendarDays,
  Infinity as Loop,
  TrendingUp,
  Swords,
  Smartphone,
  Bot,
  Plane,
  Wallet,
  Coffee,
  Clapperboard,
} from "lucide-react";
import { edition, today, highlights } from "@/lib/data";
import { meta } from "@/lib/meta";
import { Problem } from "./problem";
import { reason } from "@/lib/genrank-cache";
import { brandLabel, packs, Category } from "@/lib/game";
import { Strip } from "./records";

export const metadata = meta(
  "AI 추천 브랜드 대결",
  "AI 추천 순위를 맞히세요. 오늘의 5문제, 무한 연승, 주간 급상승과 테마별 대결.",
  "/",
);
async function Weekly({ cats, week }: { cats: Category[]; week: string }) {
  try {
    const { close, up } = await highlights(cats, week);
    return (
      <div className="columns">
        <div>
          <h2>
            <Swords />
            박빙 TOP 3
          </h2>
          {!close.length && <p>비교할 점수가 없습니다.</p>}
          {close.map((m, i) => (
            <a
              className="line"
              key={i}
              href={
                "/play/" +
                encodeURIComponent(m.key) +
                "?" +
                new URLSearchParams({
                  match: m.pair
                    .map((b) => b.id)
                    .sort()
                    .join(","),
                })
              }
            >
              <i>0{i + 1}</i>
              <span>
                {m.pair.map((b) => brandLabel(b.name)[0]).join(" vs ")}
              </span>
              <b>{m.gap.toFixed(1)}점 차</b>
              <ArrowUpRight size={16} />
            </a>
          ))}
        </div>
        <div>
          <h2>
            <TrendingUp />
            4주 급상승 TOP 3
          </h2>
          {up.some((v) => v.brand.breaks?.length) && (
            <p className="text-sm">
              첫 주와 최근 주의 순위 차이입니다. 기간 중 측정 방식이
              변경됐습니다.
            </p>
          )}
          {!up.length && <p>4주간 상승한 기록이 없습니다.</p>}
          {up.map(({ brand, key, gain }, i) => (
            <a
              className="line"
              key={brand.id}
              href={"/c/" + encodeURIComponent(key)}
            >
              <i>0{i + 1}</i>
              <span>{brandLabel(brand.name)[0]}</span>
              <b>▲ {gain}계단</b>
              <ArrowUpRight size={16} />
            </a>
          ))}
        </div>
      </div>
    );
  } catch (e) {
    return <Problem error={reason(e)} />;
  }
}
const icons: Record<string, typeof Bot> = {
  tech: Smartphone,
  ai: Bot,
  travel: Plane,
  life: Wallet,
  food: Coffee,
  media: Clapperboard,
};
export default async function Home() {
  const { cats, error, week } = await edition(),
    day = today();
  return (
    <>
      <section className="hero">
        <div className="intro">
          <div className="kicker">
            <span>RANKFIGHT</span> {day.replaceAll("-", ".")}
          </div>
          <h1>
            AI 추천 순위,
            <br />
            <em>누가 더 높을까?</em>
          </h1>
          <p>두 브랜드 중 AI 추천 순위가 더 높은 쪽을 고르세요.</p>
          <div className="actions">
            <a href="/daily" className="btn red">
              <CalendarDays />
              오늘의 5문제
            </a>
            <a href="/endless" className="btn">
              <Loop />
              무한 연승
            </a>
            <a href="/movers" className="btn">
              <TrendingUp />
              급상승 대결
            </a>
          </div>
        </div>
        <div role="img" aria-label="맞붙는 두 권투 글러브" className="gloves" />
      </section>
      <Strip day={day} />
      {error ? (
        <Problem error={error} />
      ) : (
        <>
          <section className="packs">
            <div className="flex items-center justify-between">
              <h2>테마 팩</h2>
              <small>PICK YOUR FIGHT</small>
            </div>
            <div className="packgrid">
              {packs(cats).map((p) => {
                const Icon = icons[p.slug];
                return (
                  <a key={p.slug} href={"/pack/" + p.slug}>
                    <h3>
                      <Icon size={21} />
                      {p.title}
                    </h3>
                    <p>
                      {brandLabel(p.cats[0].leaders[0].name)[0]} <i>VS</i>{" "}
                      {brandLabel(p.cats[0].leaders[1].name)[0]}
                    </p>
                    <div>
                      카테고리 {p.cats.length}개 <b>플레이 →</b>
                    </div>
                  </a>
                );
              })}
            </div>
          </section>
          <section className="high">
            <h2>이번 주 대결</h2>
            <p>각 테마 대표 카테고리의 이번 주 상위 20위 이내 기준</p>
            <Weekly cats={cats} week={week} />
          </section>
        </>
      )}
    </>
  );
}
