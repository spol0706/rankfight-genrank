import { profile } from "@/lib/research";
import { edition } from "@/lib/data";
import { compareUrl, entityUrl } from "@/lib/game";
import { meta } from "@/lib/meta";
import { reason } from "@/lib/genrank-cache";
import { Problem } from "../../problem";
import { Proof, AskLink, BrandLink } from "../../proof";
import { Trend, Sources, web } from "../../insight";
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props) {
  const { id } = await params,
    name = await profile(id)
      .then((d) => d.entity.name)
      .catch(() => "브랜드");
  return meta(
    name + " AI 추천 기록",
    name + "의 카테고리별 순위, 4주 추세와 자주 인용된 출처를 확인하세요.",
    entityUrl(id),
  );
}
export default async function Page({ params }: Props) {
  try {
    const { id } = await params,
      d = await profile(id),
      { week } = await edition();
    return (
      <section className="paper">
        <small>BRAND FILE</small>
        <h1>{d.entity.name}</h1>
        <Proof week={week} b={d.entity} />　
        {web(d.entity.website) && (
          <a href={web(d.entity.website)}>공식 사이트 ↗</a>
        )}
        <h2>분야별 AI 추천 기록</h2>
        <p>점선은 측정 방식이 바뀐 구간입니다.</p>
        <div className="split">
          {d.categories.map((r) => (
            <article className="panel" key={r.key}>
              <h3>
                {r.name_ko} · {r.rank}위 · {r.score.toFixed(1)}점
              </h3>
              <Trend p={d} rank={r} />
              <Proof week={week} cat={r.key} />
            </article>
          ))}
        </div>
        <Sources p={d} />
        <h2>대표 질문</h2>
        {d.questions.map((q) => (
          <div className="fact" key={q.slug}>
            <AskLink q={q} />
            <Proof week={week} q={q.slug} />
          </div>
        ))}
        <h2>함께 언급된 후보</h2>
        {d.co_mentions.slice(0, 6).map((b) => (
          <div className="fact" key={b.id}>
            <BrandLink b={b} />
            <Proof week={week} b={b} />
            <a className="go" href={compareUrl(id, b.id, "")}>
              근거 비교 →
            </a>
          </div>
        ))}
      </section>
    );
  } catch (e) {
    return <Problem error={reason(e)} />;
  }
}
