import {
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
import { board } from "@/lib/research";
import { Discover, Example } from "./discover";
import { BrandLink, Proof } from "./proof";
import { edition, today } from "@/lib/data";
import { meta } from "@/lib/meta";
import { Problem } from "./problem";
import { reason } from "@/lib/genrank-cache";
import { packs, shuffle, seeded } from "@/lib/game";
import { Strip } from "./records";

export const metadata = meta(
  "AI 추천 브랜드 대결",
  "오늘 밤 살 제품, 여행지, 앱을 고르기 전 1분 블라인드 테스트로 내 예상과 AI 추천 순위, 인용 출처를 비교하세요.",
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
          <p>
            오늘 밤 뭘 살지, 어디 갈지, 어떤 앱을 쓸지 고민될 때<br />
            1분 안에 내 예상과 AI 추천의 차이를 확인하세요.
          </p>
          <a className="btn red try" href="/check">
            두 후보 검색하고 블라인드 검증 →
          </a>
          <div className="actions">
            <a href="/daily" className="btn">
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
            <div className="packIndex">
              {shuffle(packs(cats), seeded(day)).map((p, i) => {
                const Icon = icons[p.slug],
                  cat = p.cats[0];
                return (
                  <article key={p.slug}>
                    <small>{i ? "0" + i : "TODAY"}</small>
                    <h3>
                      <Icon size={20} />
                      {p.title}
                    </h3>
                    <div>
                      <BrandLink b={cat.leaders[0]} /> vs{" "}
                      <BrandLink b={cat.leaders[1]} />
                    </div>
                    <Proof week={week} cat={cat.key} />
                    <a className="go" href={"/pack/" + p.slug}>
                      플레이 →
                    </a>
                  </article>
                );
              })}
            </div>
          </section>
          <Discover />
          <Example />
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
