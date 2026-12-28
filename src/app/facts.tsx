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
      sources = concentration(p.sources).slice(0, 3),
      selected = rows.find((b) => b.id === id),
      other = rows.find((b) => b.rank === 1 && b.id !== id);
    const candidates = await Promise.all(rows.slice(0, 6).map(async b=>{
      const entity = b.id===id ? p : await profile(b.id).catch(()=>null);
      return {name:b.name, questions:entity?.questions ?? []};
    }));
    const coverage=(slug:string)=>candidates.filter(c=>c.questions.some(v=>v.slug===slug)).length;
    const common=[...p.questions].sort((a,b)=>coverage(b.slug)-coverage(a.slug))[0];
    const rankings = (common?.models ?? []).flatMap(model=>{
      const entries=candidates.flatMap(candidate=>{
        const record=candidate.questions.find(v=>v.slug===common.slug)?.models?.find(m=>m.model_id===model.model_id);
        return record && record.trials>0 && record.mentions>=0 && record.mentions<=record.trials ? [{name:candidate.name,rate:record.mentions/record.trials,record}] : [];
      }).sort((a,b)=>b.rate-a.rate);
      return entries.length>=2 ? [{model:model.model_id,entries}] : [];
    });
    return (
      <section className="facts">
        <h2>AI 추천 실측 리포트</h2>
        <p>
          {p.entity.name} · 측정 주차 {week} ·{" "}
          <a href={original("e", p.entity.slug)} target="_blank" rel="noopener noreferrer">GenRank 원문 ↗</a>
        </p>
        {rankings.length>0 && <div>
          <b>{common.text} · 공개 후보 중 {new Set(rankings.map(row=>row.entries[0].name)).size>1?"모델별 선두가 다릅니다":"선두 후보가 같습니다"}</b>
          {rankings.map(({model,entries})=><p key={model}>{model} · {entries[0].name} ({entries[0].record.mentions}/{entries[0].record.trials}) · {entries.slice(1,3).map((entry,i)=> entry.name+" 대비 "+((entries[0].rate-entry.rate)*100).toFixed(1)+"%p").join(" · ")}</p>)}
        </div>}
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
            상위 {sources.length}개 출처 비중 {sources.map((s) => s.domain).join(" · ")} ·{" "}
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
