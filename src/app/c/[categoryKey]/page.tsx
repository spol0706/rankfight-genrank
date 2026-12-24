import { EmptyState } from "../../states";
import { meta, Params } from "@/lib/meta";
import { edition, question, roster } from "@/lib/data";
import { brandLabel, original, pairs, seeded } from "@/lib/game";
import { Problem } from "../../problem";
import { reason } from "@/lib/genrank-cache";
import { Proof, BrandLink, AskLink } from "../../proof";
import { ArrowUpRight } from "lucide-react";
export async function generateMetadata({ params }: Params) {
  const key = (await params).categoryKey;
  const name =
    (await edition()).cats.find((c) => c.key === key)?.name_ko || "카테고리";
  return meta(
    name + " 대결 기록",
    name + " 분야의 이번 주 박빙 승부와 브랜드 퀴즈를 확인하세요.",
    "/c/" + encodeURIComponent(key),
  );
}
export default async function Page({ params }: Params) {
  const key = (await params).categoryKey;
  const { cats, error, week } = await edition();
  const cat = cats.find((c) => c.key === key);
  if (!cat) return error ? <Problem error={error} /> : <EmptyState category />;
  try {
    const q = await question(cat, week);
    const list = pairs(cat, await roster(cat, week), seeded(week))
      .filter((m) => m.kind !== "주간 급상승")
      .sort((a, b) => a.gap - b.gap)
      .slice(0, 3);
    if (!list.length) return <EmptyState category />;
    return (
      <section className="arena">
        <small>{week} · MATCH ARCHIVE</small>
        <h1>{cat.name_ko}</h1>
        <p className="prompt">
          {q ? <AskLink q={q} /> : cat.name_ko + " 관련 질문 종합"}
        </p>
        <p>상위 20개 중 점수 차가 가장 작은 대결부터 골라 보세요.</p>
        {list.map((m, i) => (
          <div className="archiveRow" key={i}>
            <div>
              {m.pair.map((b) => (
                <span key={b.id}>
                  <BrandLink b={b} /> <a href={original("e", b.slug)}>원문 ↗</a>
                  　
                </span>
              ))}
              <Proof week={week} cat={key} />
            </div>
            <a
              className="row duel"
              href={
                "/play/" +
                encodeURIComponent(key) +
                "?" +
                new URLSearchParams({
                  match: m.pair
                    .map((b) => b.id)
                    .sort()
                    .join(","),
                })
              }
            >
              <span>{m.kind}</span>
              <b>
                {brandLabel(m.pair[0].name)[0]} <i>VS</i>{" "}
                {brandLabel(m.pair[1].name)[0]}
              </b>
              <ArrowUpRight />
            </a>
          </div>
        ))}
        <a
          className="btn red mx-auto my-6"
          href={"/play/" + encodeURIComponent(key)}
        >
          연승 도전하기
        </a>
        <a href={original("c", key)}>GenRank.com 카테고리 원문 ↗</a>
      </section>
    );
  } catch (e) {
    return <Problem error={reason(e)} />;
  }
}
