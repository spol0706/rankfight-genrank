import { profile } from "@/lib/research";
import { families, original, concentration } from "@/lib/game";
import type { Brand } from "@/lib/game";
export async function Facts({
  id,
  week,
  rows,
}: {
  id: string;
  week: string;
  rows: Brand[];
}) {
  try {
    const p = await profile(id),
      q = p.questions[0],
      models = q ? families(q.models) : [],
      top = models[0],
      low = models.at(-1),
      sources = concentration(p.sources).slice(0, 2),
      selected = rows.find((b) => b.id === id),
      other = rows.find((b) => b.rank === 1 && b.id !== id);
    return (
      <section className="facts">
        <h2>AI 추천 실측 리포트</h2>
        <p>
          {p.entity.name} · 측정 주차 {week} ·{" "}
          <a href={original("e", p.entity.slug)} target="_blank" rel="noopener noreferrer">GenRank 원문 ↗</a>
        </p>
        {top && low && models.length > 1 ? (
          <p>
            {q.text} · 최근 4주
            <br />
            {top.name} {(top.rate * 100).toFixed(1)}% vs {low.name}{" "}
            {(low.rate * 100).toFixed(1)}% ·{" "}
            {((top.rate - low.rate) * 100).toFixed(1)}%p 차이
          </p>
        ) : (
          <p>모델별 비교 기록 부족</p>
        )}
        {selected && other && (
          <p>
            현재 {selected.rank}위 · {other.name} {other.rank}위와{" "}
            {Math.abs(selected.score - other.score).toFixed(1)}점 차이
          </p>
        )}
        {sources.length > 0 && (
          <p>
            상위 인용 {sources.map((s) => s.domain).join(" · ")} ·{" "}
            {sources.reduce((n, s) => n + s.share, 0).toFixed(1)}%<br />
            공개 도메인별 인용 답변 수 합계 기준
          </p>
        )}
      </section>
    );
  } catch {
    return (
      <p>
        AI 근거 조회 지연 · <a href="">다시 불러오기</a>
      </p>
    );
  }
}
