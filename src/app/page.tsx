import { TrendingUp, Swords } from "lucide-react";
import { board } from "@/lib/research";
import { Discover } from "./discover";
import { BrandLink, Proof } from "./proof";
import { edition, today } from "@/lib/data";
import { meta } from "@/lib/meta";
import { Problem } from "./problem";
import { reason } from "@/lib/genrank-cache";
import { packs, shuffle, seeded, compareUrl } from "@/lib/game";

export const metadata = meta(
  "AI 추천 편향 검증기",
  "결제·방문 전 30초, 두 후보의 AI 모델별 언급과 인용 출처 쏠림을 내 기준으로 다시 따져 보세요.",
  "/",
);
async function Weekly({ week }: { week: string }) {
  try {
    const { weekly } = await board();
    if (typeof weekly === "string") return <Problem error={weekly} />;
    const { close, up } = weekly;
    return (
      <div className="columns">
        <div>
          <h2>
            <Swords />
            박빙 TOP 3
          </h2>
          {!close.length && <p>비교할 점수가 없습니다.</p>}
          {close.map((m, i) => (
            <article className="weeklyRow" key={i}>
              <div>
                {m.pair.map((b) => (
                  <BrandLink key={b.id} b={b} />
                ))}
              </div>
              <Proof week={week} cat={m.key} />
              <a
                className="go"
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
                {m.gap.toFixed(1)}점 차 · 대결 →
              </a>
            </article>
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
            <article className="weeklyRow" key={brand.id}>
              <BrandLink b={brand} />
              <Proof week={week} b={brand} />
              <a className="go" href={"/c/" + encodeURIComponent(key)}>
                ▲ {gain}계단 · 기록 →
              </a>
            </article>
          ))}
        </div>
      </div>
    );
  } catch (e) {
    return <Problem error={reason(e)} />;
  }
}
export default async function Home() {
  const { cats, error, week } = await edition(),
    day = today();
  return (
    <>
      <section className="lead">
        <div>
          <div className="kicker">
            <span>RANKFIGHT</span> 결제·방문 전 30초
          </div>
          <h1>
            AI 추천 <em>편향 검증기</em>
          </h1>
          <p>
            쇼핑 결제나 앱 구독, 숙소 예약 직전 두 후보가 고민될 때.
            <br />
            AI마다 얼마나 자주 언급했는지, 어떤 출처에 쏠렸는지
            <br />
            내가 믿는 기준으로 다시 따져 보세요.
          </p>
          <a className="btn red" href="/check">
            두 후보 검색하고 비교하기 →
          </a>
          <a className="go" href="/saved">
            저장한 결정 이어 보기 →
          </a>
        </div>
        <div
          className="printGloves"
          role="img"
          aria-label="두 후보를 상징하는 복싱 글러브"
        />
      </section>
      {error ? (
        <Problem error={error} />
      ) : (
        <>
          <Discover />
          <section className="packs">
            <h2>분야별로 바로 비교</h2>
            <div className="indexList">
              {shuffle(packs(cats), seeded(day)).map((p, i) => {
                const cat = p.cats[0],
                  [a, b] = cat.leaders;
                return (
                  <article key={p.slug}>
                    <small>0{i + 1}</small>
                    <b>{p.title}</b>
                    <a
                      className="inside"
                      href={compareUrl(a.id, b.id, cat.key)}
                    >
                      {a.name} vs {b.name} →
                    </a>
                    <Proof week={week} cat={cat.key} />
                    <a href={"/pack/" + p.slug}>테마 팩 →</a>
                  </article>
                );
              })}
            </div>
          </section>
          <div className="switches">
            <a href="/daily">오늘의 5문제</a>
            <a href="/endless">무한 연승</a>
            <a href="/movers">급상승 대결</a>
          </div>
          <section className="high">
            <h2>이번 주 대결</h2>
            <p>각 테마 대표 카테고리의 이번 주 상위 20위 이내 기준</p>
            <Weekly week={week} />
          </section>
        </>
      )}
    </>
  );
}
