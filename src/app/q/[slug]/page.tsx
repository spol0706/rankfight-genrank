import { answer } from "@/lib/research";
import {
  original,
  compareUrl,
  modelName,
  questionUrl,
  popular,
} from "@/lib/game";
import { meta } from "@/lib/meta";
import { reason } from "@/lib/genrank-cache";
import { Problem } from "../../problem";
import { Proof, BrandLink } from "../../proof";
import { web } from "../../insight";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params,
    name = await answer(slug)
      .then((d) => d.question.text)
      .catch(() => "질문");
  return meta(
    name,
    name + "에 대한 AI 모델별 추천 후보와 인용 근거를 살펴보세요.",
    questionUrl(slug),
  );
}
export default async function Page({ params }: Props) {
  try {
    const { slug } = await params,
      d = await answer(slug),
      week = d.week_start;
    const candidates = [
      ...new Map(
        d.responses
          .flatMap((r) => r.entities)
          .filter((b) => popular(b.name))
          .map((b) => [b.id, b]),
      ).values(),
    ];
    return (
      <section className="paper">
        <small>QUESTION FILE</small>
        <h1>{d.question.text}</h1>
        <Proof week={week} q={slug} />
        {candidates.length >= 2 && (
          <a
            className="btn red"
            href={compareUrl(
              candidates[0].id,
              candidates[1].id,
              d.question.categories[0],
            )}
          >
            {candidates[0].name} vs {candidates[1].name} 편향 비교 →
          </a>
        )}
        <h2>이번 주 모델별 추천 결과</h2>
        {!d.responses.length && <p>이번 주 공개된 응답이 없습니다.</p>}
        <div className="split">
          {d.responses.map((r, i) => (
            <article key={i} className="panel">
              <h3>{modelName(r.model_id)}</h3>
              <Proof week={week} q={slug} />
              {r.entities.map((b) => (
                <div className="fact" key={b.id}>
                  <BrandLink b={b} />
                  <b>{b.rank ? b.rank + "위" : "언급"}</b>
                  <a
                    href={original("e", b.slug)}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={b.name + " 원문"}
                  >
                    원문 ↗
                  </a>
                </div>
              ))}
              <h3>인용 출처</h3>
              {r.citations.length
                ? [
                    ...new Map(r.citations.map((c) => [c.domain, c])).values(),
                  ].map((c) => (
                    <a
                      className="domain"
                      key={c.domain}
                      href={web(c.url)}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {c.domain} ↗
                    </a>
                  ))
                : "공개된 인용 없음"}
            </article>
          ))}
        </div>
      </section>
    );
  } catch (e) {
    return <Problem error={reason(e)} />;
  }
}
