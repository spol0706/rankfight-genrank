import { Picker } from "./picker";
import { packs } from "@/lib/game";
import { report } from "@/lib/research";
import { compareUrl, blind } from "@/lib/game";
import { edition } from "@/lib/data";
import { meta } from "@/lib/meta";
import { Problem } from "../problem";
import { reason } from "@/lib/genrank-cache";
import { Proof } from "../proof";
export const metadata = meta(
  "두 후보 블라인드 검증",
  "오늘 고를 제품이나 앱 두 개를 검색하고 AI 추천 순위를 보기 전에 내 예상을 선택하세요.",
  "/check",
);
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    a?: string;
    b?: string;
    c?: string;
    left?: string;
    right?: string;
  }>;
}) {
  const { a, b, c = "", left = "", right = "" } = await searchParams;
  const { week, cats, error } = await edition();
  async function form() {
    try {
      if (a && b) {
        const { profiles, cat } = await report(a, b, c);
        return (
          <>
            <h2>{cat.name_ko} · 어느 쪽이 더 높을까요?</h2>
            <div className="cards">
              {profiles.map((p) => (
                <a
                  key={p.entity.id}
                  className="pick"
                  href={
                    compareUrl(a!, b!, cat.key) +
                    "&pick=" +
                    encodeURIComponent(p.entity.id)
                  }
                >
                  {p.entity.name}
                </a>
              ))}
            </div>
            <Proof week={week} cat={cat.key} />
          </>
        );
      }
      return null;
    } catch (e) {
      return <Problem error={reason(e)} />;
    }
  }
  return (
    <section className="paper check">
      <small>BLIND TEST</small>
      <h1>두 후보, 내 감부터 확인하기</h1>
      <p>
        같은 분야에서 측정된 두 후보를 고르세요. 먼저 예상한 뒤 순위와 근거를
        공개합니다.
      </p>
      {error ? (
        <Problem error={error} />
      ) : a && b ? (
        <>
          {await form()}
          <a className="go" href="/check">
            다른 후보 검색 →
          </a>
        </>
      ) : (
        <Picker left={left} right={right}>
          <h2>지금 바로 검증하는 인기 매치업</h2>
          <div className="quick">
            {packs(cats).map((t) => {
              const cat = t.cats[0],
                [x, y] = cat.leaders;
              return (
                <div key={cat.key}>
                  <a className="matchChip" href={blind(x.id, y.id, cat.key)}>
                    {x.name} vs {y.name} →
                  </a>
                  <Proof week={week} cat={cat.key} />
                </div>
              );
            })}
          </div>
        </Picker>
      )}
    </section>
  );
}
