import { edition } from "@/lib/data";
import { report } from "@/lib/research";
import { reason } from "@/lib/genrank-cache";
import { meta } from "@/lib/meta";
import { original, concentration } from "@/lib/game";
import { Discover, Example } from "../discover";
import { Panel } from "../insight";
import { AskLink, Proof } from "../proof";
import { Problem } from "../problem";
import { Share } from "../share";
export const metadata = meta(
  "두 브랜드 근거 비교",
  "공통 분야 순위, 모델별 언급과 인용 출처 쏠림을 확인하고 선택 전 질문을 저장하세요.",
  "/compare",
);
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string; c?: string; pick?: string }>;
}) {
  const { a, b, c = "", pick } = await searchParams;
  const { week } = await edition();
  async function body() {
    if (!a || !b) return <Example />;
    try {
      const { profiles, ranks, cat, questions } = await report(a, b, c);
      const selected = profiles.findIndex((p) => p.entity.id === pick);
      const same = profiles.every((p) =>
        p.questions.some((q) => q.slug === questions[0]?.slug),
      );
      const lines = profiles.flatMap((p, i) => {
        const top = concentration(p.sources)[0];
        return [
          p.entity.name +
            " · " +
            ranks[i].rank +
            "위 · " +
            ranks[i].score.toFixed(1) +
            "점",
          top
            ? "최다 인용 " + top.domain + " " + top.share.toFixed(1) + "%"
            : "인용 정보 없음",
        ];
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
          <p>
            {same
              ? "두 후보가 함께 언급된 질문입니다."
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
          <Share
            day={week}
            label={cat.name_ko + " 비교 · 측정 주차"}
            mark=""
            tier=""
            hits={[]}
            report={lines}
          />
        </>
      );
    } catch (e) {
      return <Problem error={reason(e)} />;
    }
  }
  return (
    <section className="paper">
      <small>DECISION REPORT</small>
      <h1>두 브랜드 근거 비교</h1>
      {await body()}
      <a href="/check" className="btn red">
        오늘 밤 고민하는 다른 후보 직접 비교 →
      </a>
      <Discover />
    </section>
  );
}
