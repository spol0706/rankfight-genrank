import { edition, roster } from "@/lib/data";
import { report } from "@/lib/research";
import { reason } from "@/lib/genrank-cache";
import { meta } from "@/lib/meta";
import { original, families } from "@/lib/game";
import { Discover, Example } from "../discover";
import { Panel } from "../insight";
import { AskLink, Proof } from "../proof";
import { Problem } from "../problem";
import { Decision } from "./decision";
import { sourceStats } from "@/lib/weights";
export const metadata = meta(
  "내 기준 AI 추천 편향 비교",
  "공통 분야 순위, 모델별 언급과 인용 출처 쏠림을 확인하고 선택 전 질문을 저장하세요.",
  "/compare",
);
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    a?: string;
    b?: string;
    c?: string;
    pick?: string;
    w?: string;
    q?: string;
  }>;
}) {
  const { a, b, c = "", pick, w = "", q = "" } = await searchParams;
  const { week } = await edition();
  async function body() {
    if (!a || !b) return <Example />;
    try {
      const { profiles, ranks, cat, questions } = await report(a, b, c);
      const selected = profiles.findIndex((p) => p.entity.id === pick);
      const same = profiles.every((p) =>
        p.questions.some((q) => q.slug === questions[0]?.slug),
      );
      const history = await roster(cat, week).catch(() => []);
      const sorted = history.map((h) => h.score).sort((a, b) => a - b),
        mid = Math.floor(sorted.length / 2);
      const median =
        sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
      const pair = profiles.map((p, i) => {
        const b = history.find((h) => h.id === p.entity.id);
        return {
          id: p.entity.id,
          slug: p.entity.slug,
          name: p.entity.name,
          rank: ranks[i].rank,
          source: sourceStats(p.sources, p.entity.website || ""),
          rise:
            b?.trend && b.trend[0] > b.rank && b.score < median
              ? "4주간 ▲" +
                (b.trend[0] - b.rank) +
                "계단 · " +
                b.score.toFixed(1) +
                "점, 분야 상위 20위 내 중앙값 " +
                median.toFixed(1) +
                "점 미만"
              : "",
        };
      });
      const topics = questions
        .filter((t) =>
          profiles.every((p) => p.questions.some((v) => v.slug === t.slug)),
        )
        .map((t) => {
          const models = profiles.map((p) =>
            families(p.questions.find((v) => v.slug === t.slug)!.models),
          );
          return {
            slug: t.slug,
            text: t.text,
            rows: [...new Set(models.flat().map((m) => m.name))]
              .sort()
              .map((name) => ({
                name,
                rates: models.map(
                  (list) => list.find((m) => m.name === name)?.rate ?? null,
                ),
              })),
          };
        });
      return (
        <>
          <h2>{cat.name_ko}</h2>
          <Proof week={week} cat={cat.key} />
          {selected >= 0 && (
            <p className="judgement">
              내 예상 · {profiles[selected].entity.name}　
              {ranks[0].rank === ranks[1].rank
                ? "공동 순위입니다."
                : ranks[selected].rank < ranks[1 - selected].rank
                  ? "AI 순위와 일치했어요."
                  : "AI 순위는 반대였어요."}
            </p>
          )}
          <Decision
            pair={pair}
            topics={topics}
            week={week}
            cat={cat.key}
            initial={typeof w === "string" ? w : ""}
            slug={q}
          >
            <details>
              <summary>
                GenRank 원점수 · 4주 추이 · 대표 질문 근거 펼치기
              </summary>
              <p>
                {same
                  ? "아래는 첫 번째 공통 질문에 대한 원본 기록입니다."
                  : "각 후보의 대표 질문이 달라 언급률을 직접 비교하기 어렵습니다."}{" "}
                점선은 측정 방식 변경 구간입니다.
              </p>
              <div className="split">
                {profiles.map((p, i) => (
                  <Panel
                    key={p.entity.id}
                    p={p}
                    week={week}
                    rank={ranks[i]}
                    slug={same ? questions[0]?.slug : undefined}
                  />
                ))}
              </div>
              <h2>선택 전 체크할 질문</h2>
              {questions.slice(0, 3).map((q) => (
                <div className="fact" key={q.slug}>
                  <AskLink q={q} />
                  <Proof week={week} q={q.slug} />
                </div>
              ))}
              {questions.length < 3 && <p>공개된 질문만 표시합니다.</p>}
              <a className="go" href={original("c", cat.key)}>
                실제 근거 원문 확인하기 ↗
              </a>
            </details>
          </Decision>
        </>
      );
    } catch (e) {
      return <Problem error={reason(e)} />;
    }
  }
  return (
    <section className="paper">
      <small>DECISION REPORT</small>
      <h1>내 기준 AI 편향 비교</h1>
      {await body()}
      <a href="/check" className="btn red">
        다른 후보 직접 비교 →
      </a>
      {!a && <Discover />}
    </section>
  );
}
