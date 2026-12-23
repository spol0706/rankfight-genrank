import { Profile, Rank } from "@/lib/research";
import { concentration, families, questionUrl, original } from "@/lib/game";
import { Proof, BrandLink } from "./proof";
export function web(url?: string) {
  if (!url) return undefined;
  try {
    const u = new URL(/^https?:\/\//i.test(url) ? url : "https://" + url);
    if (u.protocol === "https:" || u.protocol === "http:") return u.href;
  } catch {}
}
export function Trend({ p, rank }: { p: Profile; rank: Rank }) {
  const points = p.trend
    .find((t) => t.category.key === rank.key)
    ?.points.slice()
    .sort((a, b) => a.week_start.localeCompare(b.week_start));
  if (points?.length !== 4 || points.some((v) => !(v.rank > 0)))
    return <p>4주 기록 부족</p>;
  const low = Math.min(...points.map((v) => v.rank)),
    high = Math.max(...points.map((v) => v.rank));
  const xy = points.map((v, i) => [
    24 + i * 84,
    16 + (34 * (v.rank - low)) / Math.max(1, high - low),
  ]);
  return (
    <figure>
      <figcaption>
        4주 순위 · {points.map((v) => v.rank + "위").join(" → ")}
      </figcaption>
      <svg viewBox="0 0 300 80" role="img" aria-label="4주 순위 추세">
        {xy.map(([x, y], i) => (
          <g key={i}>
            {i > 0 && (
              <line
                stroke="#0f6b4f"
                strokeWidth="3"
                x1={xy[i - 1][0]}
                y1={xy[i - 1][1]}
                x2={x}
                y2={y}
                strokeDasharray={
                  points[i - 1].methodology_version.split(".")[0] !==
                  points[i].methodology_version.split(".")[0]
                    ? "4 4"
                    : undefined
                }
              />
            )}
            <circle cx={x} cy={y} r="5" />
            <text x={x} y="74" fontSize="12" textAnchor="middle">
              {points[i].week_start.slice(5)}
            </text>
          </g>
        ))}
      </svg>
    </figure>
  );
}
export function Sources({ p }: { p: Profile }) {
  const rows = concentration(p.sources);
  return (
    <section>
      <h3>인용 출처 쏠림</h3>
      {rows.length ? (
        <>
          <p>공개 도메인별 인용 답변 수 합계 기준</p>
          {rows.slice(0, 3).map((s) => (
            <div className="fact" key={s.domain}>
              <a href={web(s.domain)} rel="noreferrer" target="_blank">
                {s.domain} ↗
              </a>
              <b>
                {s.answers}건 · {s.share.toFixed(1)}%
              </b>
            </div>
          ))}
        </>
      ) : (
        <p>공개된 출처가 없습니다.</p>
      )}
    </section>
  );
}
export function Panel({
  p,
  week,
  rank,
  slug,
}: {
  p: Profile;
  week: string;
  rank: Rank;
  slug?: string;
}) {
  const q = p.questions.find((q) => q.slug === slug) ?? p.questions[0];
  return (
    <article className="panel">
      <h2>
        <BrandLink b={p.entity} />
      </h2>
      <Proof week={week} b={p.entity} />
      <div className="bigRank">
        {rank.rank}위 · {rank.score.toFixed(1)}점
      </div>
      <Trend p={p} rank={rank} />
      <h3>모델별 언급 · 최근 4주</h3>
      {q ? (
        <>
          <a href={questionUrl(q.slug)}>{q.text}</a>
          {families(q.models).map((v) => (
            <div className="fact" key={v.name}>
              {v.name}
              <progress max={v.total} value={v.hits} />
              <b>
                {v.hits}/{v.total}
              </b>
            </div>
          ))}
        </>
      ) : (
        <p>질문 기록 부족</p>
      )}
      <Sources p={p} />
      <a href={original("c", rank.key)}>카테고리 원문 ↗</a>　
      {web(p.entity.website) && (
        <a href={web(p.entity.website)}>공식 사이트 ↗</a>
      )}
    </article>
  );
}
