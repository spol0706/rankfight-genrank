import { search, report, board } from "@/lib/research";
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
  const { week } = await edition();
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
      if (left || right) {
        const lists = await Promise.all([search(left), search(right)]);
        if (lists.some((l) => !l.length))
          return (
            <p>검색 결과가 없습니다. 다른 이름이나 키워드를 입력해 주세요.</p>
          );
        return (
          <form action="/check">
            <div className="split">
              {lists.map((list, i) => (
                <fieldset key={i}>
                  <legend>{i ? right : left} 후보</legend>
                  {list.map((b) => (
                    <label key={b.id}>
                      <input
                        required
                        type="radio"
                        name={i ? "b" : "a"}
                        value={b.id}
                      />
                      {b.name}
                    </label>
                  ))}
                </fieldset>
              ))}
            </div>
            <button className="btn red">순위 가리고 대결 시작 →</button>
          </form>
        );
      }
      const { featured, x, y } = await board();
      return (
        <>
          <a className="go" href={blind(x.id, y.id, featured.key)}>
            예시로 시작 · {x.name} vs {y.name} →
          </a>
          <Proof week={week} cat={featured.key} />
        </>
      );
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
      <form className="searchPair" action="/check">
        {["left", "right"].map((k, i) => (
          <input
            key={k}
            name={k}
            required
            minLength={2}
            maxLength={100}
            defaultValue={i ? right : left}
            aria-label={i ? "두 번째 후보" : "첫 번째 후보"}
            placeholder={i ? "예) 무신사" : "예) 쿠팡"}
          />
        ))}
        <button className="btn red">후보 검색</button>
      </form>
      {await form()}
    </section>
  );
}
