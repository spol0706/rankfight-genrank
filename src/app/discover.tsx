import { board } from "@/lib/research";
import { compareUrl, original } from "@/lib/game";
import { BrandLink, AskLink, Proof } from "./proof";
import { Problem } from "./problem";
import { reason } from "@/lib/genrank-cache";
export async function Discover() {
  try {
    const {
      featured,
      week,
      x,
      y,
      spread,
      skew,
      rise,
      profiles,
      count,
      themeCount,
    } = await board();
    const entries = [
      {
        title: "모델 갈림 지수",
        b: spread?.p.entity,
        body: spread && (
          <>
            <p>
              <AskLink q={spread.q} />
            </p>
            <b>
              {spread.first.name} {spread.first.hits}/{spread.first.total} vs{" "}
              {spread.last?.name} {spread.last?.hits}/{spread.last?.total}
            </b>{" "}
            · {(spread.gap * 100).toFixed(1)}%p 차이
          </>
        ),
      },
      {
        title: "출처 독점도 · 상위 두 곳",
        b: skew?.p.entity,
        body: skew && (
          <>
            <p>{skew.top.domains.join(" · ")}</p>
            <b>{(100 * skew.top.share).toFixed(1)}%</b> · 공개 도메인별 인용
            답변 수 합계 중 두 곳의 비중
          </>
        ),
      },
      {
        title: "낮은 점수, 빠른 상승",
        b: rise?.b,
        body: rise && (
          <>
            <p>
              상위 20위 이내 후보의 점수 중앙값 {rise.median.toFixed(1)}점 미만
            </p>
            <b>
              4주간 ▲{rise.gain}계단 · {rise.b.score.toFixed(1)}점
            </b>
            <p>측정 방식 변경의 영향이 있을 수 있어요.</p>
          </>
        ),
      },
    ];
    return (
      <section className="discover">
        <h2>이번 주 AI 편향 경보</h2>
        <p>
          테마 {themeCount}개 대표 분야 · 상위 {count}개 브랜드 분석 · 모델과
          출처는 상세 기록이 있는 {profiles.length}개 기준
        </p>
        <div className="findings">
          {entries.map(({ title, b, body }, i) => {
            const subject = i === 0 ? spread?.p : skew?.p;
            const key =
              i === 2 && rise ? rise.key : (subject?.key ?? featured.key);
            const other =
              i === 2 && rise
                ? rise.other
                : (subject?.other ?? (b?.id === x.id ? y : x));
            return (
              <article key={title}>
                <h3>{title}</h3>
                {b ? (
                  <>
                    <BrandLink b={b} />
                    <div>{body}</div>
                    <Proof week={week} b={b} />
                    <a href={original("c", key)}>분야 원문 ↗</a>
                    <a className="go" href={compareUrl(b.id, other.id, key)}>
                      내 기준 비교 →
                    </a>
                  </>
                ) : (
                  <p>비교 가능한 기록이 부족합니다.</p>
                )}
              </article>
            );
          })}
        </div>
      </section>
    );
  } catch (e) {
    return <Problem error={reason(e)} />;
  }
}
export async function Example() {
  try {
    const { featured, week, x, y } = await board();
    return (
      <section className="sample">
        <h2>이번 주 비교 예시 · {featured.name_ko}</h2>
        {[x, y].map((b) => (
          <div key={b.id}>
            <BrandLink b={b} />
            <b>{b.score.toFixed(1)}점</b>
            <Proof week={week} b={b} />
          </div>
        ))}
        <a className="go" href={compareUrl(x.id, y.id, featured.key)}>
          두 후보의 근거 비교 →
        </a>{" "}
        <Proof week={week} cat={featured.key} />
      </section>
    );
  } catch (e) {
    return <Problem error={reason(e)} />;
  }
}
