import { Clock } from "../../winter";
import { Facts } from "../../facts";
import { catalog } from "@/lib/winter";
import { profile } from "@/lib/research";
import { edition } from "@/lib/data";
import { families, original } from "@/lib/game";
import { factor } from "@/lib/battery-model";
import { weather } from "@/lib/winter";
import { Problem } from "../../problem";
import { reason } from "@/lib/genrank-cache";
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props) {
  const n = await profile((await params).id)
    .then((p) => p.entity.name)
    .catch(() => "기기");
  return {
    openGraph: {
      title: n + " 예상 방전 시각",
      description: n + " AI 추천과 기온별 방전",
      images: [
        "/device/" + encodeURIComponent((await params).id) + "/opengraph-image",
      ],
    },
    title: n + " 저온 사용 시간",
    description: n + " 도시별 방전 손실과 AI 추천 근거",
  };
}
export default async function Page({ params }: Props) {
  try {
    const p = await profile((await params).id),
      { week } = await edition(),
      cat = p.categories.find((c) =>
        /스마트폰|이어폰|노트북|전기차|보조배터리|스마트워치|태블릿/.test(
          c.name_ko,
        ),
      );
    const data = await catalog(cat?.key),
      forecast = await weather("seoul");
    return (
      <>
        <h1>{p.entity.name}</h1>
        <Clock
          initialTime={Date.now()}
          weather={forecast}
          data={{
            ...data,
            rows: [
              {
                ...p.entity,
                rank: cat?.rank || 0,
                score: cat?.score || 0,
                previous_rank: null,
              },
              ...data.rows.filter((b) => b.id !== p.entity.id),
            ],
          }}
          city="seoul"
          id={p.entity.id}
        />
        <Facts id={p.entity.id} rows={data.rows} week={week} />
        <p>
          측정 주차 {week} ·{" "}
          <a href={original("e", p.entity.slug)} target="_blank" rel="noopener noreferrer">GenRank 원문 ↗</a>
        </p>
        <a
          className="chip"
          href={"/?id=" + p.entity.id + "&c=" + (cat?.key || "")}
        >
          같은 분야 다른 후보 시뮬레이션 →
        </a>
        <h2>도시별 상온 대비 손실 · 야외 100%</h2>
        {await Promise.all(
          (["seoul", "daegu", "busan", "gangneung", "jeju"] as const).map(
            async (s, i) => {
              const w = await weather(s);
              if (!w.temps.length)
                return (
                  <article key={s}>
                    <a href={"/city/" + s}>기온 조회 재시도</a>
                  </article>
                );
              return (
                <article key={s}>
                  <a href={"/city/" + s}>
                    {["서울", "대구", "부산", "강릉", "제주"][i]}
                  </a>
                  Open-Meteo {w.temp}°C
                  <b>{((1 - factor(w.temp)) * 100).toFixed(1)}%</b>
                </article>
              );
            },
          ),
        )}
        <h2>대표 질문별 언급 / 시행</h2>
        {p.questions.slice(0, 2).map((q) => (
          <div key={q.slug}>
            <h3>{q.text}</h3>
            {families(q.models).map((m) => (
              <article key={m.name}>
                {m.name}
                <b>
                  {m.hits} / {m.total}
                </b>
              </article>
            ))}
          </div>
        ))}
        {!p.questions.length && "공개 질문 없음"}
        <h2>인용 도메인</h2>
        {p.sources.slice(0, 8).map((s) => (
          <article key={s.domain}>
            {s.domain} · {s.answers}건
          </article>
        ))}
      </>
    );
  } catch (e) {
    return <Problem error={reason(e)} />;
  }
}
