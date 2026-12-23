"use client";
import { useState, useEffect, useRef } from "react";
import {
  Match,
  delta,
  changeLabel,
  modelName,
  selectEvidence,
  brandLabel,
  original,
  shuffle,
  nextIndex,
  Evidence,
  Brand,
} from "@/lib/game";
import { ArrowRight } from "lucide-react";
import { compareUrl, questionUrl } from "@/lib/game";
import { BrandLink, Proof } from "./proof";
import { Share } from "./share";
import { playTone, record, useTier } from "./records";

function ReportLink({ m }: { m: Match }) {
  return (
    <a
      className="go reportLink"
      href={compareUrl(m.pair[0].id, m.pair[1].id, m.key)}
    >
      두 브랜드 근거·비교 리포트 보기 →
    </a>
  );
}
function Links({ m }: { m: Match }) {
  return (
    <div className="links">
      {[
        ...m.pair.map((b) => [b.name, original("e", b.slug)]),
        [m.name, original("c", m.key)],
      ].map(([label, url], i) => (
        <a key={i} title={label} href={url} target="_blank" rel="noreferrer">
          {i === 2 ? "카테고리" : brandLabel(label)[0]} ↗
        </a>
      ))}
    </div>
  );
}
function Roll({ score }: { score: number }) {
  const [value, set] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      set(score);
      return;
    }
    const start = performance.now();
    let frame = 0;
    function tick(now: number) {
      const t = Math.min(1, Math.max(0, (now - start) / 350));
      set(score * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [score]);
  return <>{value.toFixed(1)}</>;
}
function Spark({ b, max }: { b: Brand; max: number }) {
  const ranks = b.trend;
  if (!ranks) return <div>{brandLabel(b.name)[0]} · 4주 기록 부족</div>;
  const delta = ranks[2] - ranks[3];
  const points = ranks.map((r, i) => [
    5 + i * 34,
    4 + (22 * (r - 1)) / Math.max(1, max - 1),
  ]);
  return (
    <div className="spark" title={ranks.join(" → ")}>
      <b className="brandShort" title={b.name}>
        {brandLabel(b.name)[0]}
      </b>
      <svg
        width="112"
        height="31"
        role="img"
        aria-label={ranks.join("위 → ") + "위"}
      >
        {points.slice(1).map(([x, y], i) => (
          <line
            key={i}
            x1={points[i][0]}
            y1={points[i][1]}
            x2={x}
            y2={y}
            stroke="currentColor"
            strokeWidth="2"
            strokeDasharray={b.breaks?.includes(i + 1) ? "4 3" : undefined}
          />
        ))}
        {points.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="3" fill="currentColor" />
        ))}
      </svg>
      <b>
        {b.breaks?.includes(3)
          ? "기준 변경"
          : delta === 0
            ? "유지"
            : delta > 0
              ? "▲" + delta
              : "▼" + Math.abs(delta)}
      </b>
    </div>
  );
}
function Movement({ pair }: { pair: Brand[] }) {
  const scale = Math.max(1, ...pair.map((v) => Math.abs(delta(v))));
  return (
    <div className="movement" aria-label="전주 대비 순위 변동">
      <div>전주 대비</div>
      <div>0</div>
      <div>상승 →</div>
      {pair.map((v, i) => {
        const d = delta(v);
        return (
          <div className="moveRow" key={v.id}>
            <b>{i ? "B" : "A"}</b>
            <div>
              <span
                style={{
                  width: (Math.abs(d) * 50) / scale + "%",
                  ...(d < 0
                    ? { right: "50%", background: "var(--red)" }
                    : { left: "50%" }),
                }}
              />
            </div>
            <b>{changeLabel(d)}</b>
          </div>
        );
      })}
    </div>
  );
}
function Models({
  pair,
  entries,
  errors,
}: {
  pair: Brand[];
  entries: (Evidence | undefined)[];
  errors: string[];
}) {
  const different =
    entries[0] && entries[1] && entries[0].question !== entries[1].question;
  return (
    <div>
      <h3>
        모델별 언급{" "}
        <span className="text-xs">
          {different ? "각 대표 질문 기준" : "언급 / 답변"}
        </span>
      </h3>
      {entries.map((entry, i) => {
        if (!entry) return null;
        const groups = new Map<string, { count: number; total: number }>();
        for (const model of entry.models) {
          const label = modelName(model.model_id),
            sum = groups.get(label) ?? { count: 0, total: 0 };
          sum.count += model.mentions;
          sum.total += model.trials;
          groups.set(label, sum);
        }
        return (
          <div
            className="modelGroup"
            key={i}
            title={pair[i].name + " · " + entry.question}
          >
            <b>{i ? "B" : "A"}</b>
            {[...groups].slice(0, 2).map(([name, v]) => (
              <div key={name}>
                <span>{name}</span> {v.count}/{v.total}
                <progress max={v.total} value={v.count} />
              </div>
            ))}
          </div>
        );
      })}
      {!entries.some(Boolean) && !errors.some(Boolean) && "언급 정보 없음"}
      {errors.some(Boolean) && (
        <div className="text-xs">{errors.find(Boolean)}</div>
      )}
      {entries.map(
        (e, i) =>
          e?.source && (
            <div key={i} className="cite">
              {i ? "B" : "A"} 인용 {e.source}
            </div>
          ),
      )}
    </div>
  );
}
type Entry = { m: Match; hit: boolean };
function Results({
  log,
  day,
  daily,
  mode,
  best,
  week,
}: {
  log: Entry[];
  day: string;
  daily: boolean;
  mode: string;
  best: number;
  week: string;
}) {
  const tier = useTier();
  const score = log.filter((e) => e.hit).length;
  const final = log[log.length - 1].m;
  const label = daily
    ? "오늘의 5문제"
    : mode === "movers"
      ? "주간 급상승"
      : mode === "endless"
        ? "무한 연승"
        : mode === "pack"
          ? "테마 대결"
          : "카테고리 대결";
  const mark = daily ? score + "/5" : best + "연승";
  const grade = Math.round((score * 5) / log.length);
  return (
    <section className="arena results">
      <small>FINAL SCORE</small>
      <h1>{daily ? "오늘의 결과" : label + " 종료"}</h1>
      <div className="score">{mark}</div>
      <p>
        {score} / {log.length} 정답 · 출처: GenRank.com
      </p>
      <span className="tier">{tier}</span>{" "}
      {
        [
          "오늘은 억까",
          "다음엔 반전",
          "AI랑 취향 다름",
          "절반 이상 적중",
          "감이 확실함",
          "AI 독심술사",
        ][grade]
      }
      <div className="blocks">
        {log.map((e, i) => (
          <span key={i}>{e.hit ? "■" : "□"}</span>
        ))}
      </div>
      <ReportLink m={final} />
      <Share
        day={day}
        tier={tier}
        label={label}
        mark={mark}
        hits={log.map((e) => e.hit)}
      />
      <div className="actions justify-center">
        <a className="btn" href={"/play/" + encodeURIComponent(final.key)}>
          {final.name} 대결
        </a>
        <a className="btn" href={daily ? "/endless" : location.pathname}>
          {daily ? "무한 연승" : "다시 도전"}
        </a>
        <a href="/stats">내 전적 ↗</a>
      </div>
      {log.map(({ m, hit }, i) => (
        <div className="review" key={i}>
          <b>
            {i + 1}. {m.name} · {hit ? "정답" : "오답"} ·{" "}
            {brandLabel(m.pair[m.winner].name)[0]} 승리
          </b>
          <p>
            {m.pair
              .map(
                (b) =>
                  brandLabel(b.name)[0] +
                  " " +
                  b.rank +
                  "위 " +
                  b.score.toFixed(1) +
                  "점",
              )
              .join(" vs ")}{" "}
            · {m.gap.toFixed(1)}점 차
          </p>
          {mode === "movers" && (
            <p>
              {m.pair
                .map((b) => b.previous_rank + "위 → " + b.rank + "위")
                .join(" vs ")}
            </p>
          )}
          <div>
            {m.pair.map((b) => (
              <BrandLink key={b.id} b={b} />
            ))}{" "}
            <Proof week={week} cat={m.key} />
          </div>
          <Links m={m} />
          <ReportLink m={m} />
        </div>
      ))}
    </section>
  );
}
export default function Arena({
  rounds,
  week,
  day,
  mode,
  start,
  title,
}: {
  rounds: Match[];
  week: string;
  day: string;
  mode: string;
  start: number;
  title?: string;
}) {
  const daily = mode === "daily",
    endless = mode === "endless",
    rise = mode === "movers";
  const [deck, setDeck] = useState(rounds),
    [idx, index] = useState(start),
    [log, update] = useState<Entry[]>([]),
    [pick, select] = useState<number | null>(null),
    [done, end] = useState(false),
    [lives, setLives] = useState(1),
    [streak, chain] = useState(0),
    [best, peak] = useState(0);
  const used = useRef<number[]>([]);
  const m = deck[idx],
    n = log.length,
    shown = pick !== null,
    hit = pick === m.winner;
  const remaining = lives - log.filter((e) => !e.hit).length;
  const last = daily ? n === 5 : remaining === 0;
  const [info, explain] = useState<{
    match: Match;
    entries: (Evidence | undefined)[];
    errors: string[];
  }>();
  const evidence = info?.match === m ? info : undefined;
  useEffect(() => {
    if (done) return;
    const c = new AbortController();
    async function load(
      b: Brand,
    ): Promise<{ data: Evidence[]; error: string }> {
      try {
        const r = await fetch(
          "/api/detail?" + new URLSearchParams({ week, key: m.key, id: b.id }),
          { signal: c.signal },
        );
        const data = await r.json();
        return r.ok ? { data, error: "" } : { data: [], error: data };
      } catch {
        return { data: [], error: "해설 연결 실패" };
      }
    }
    Promise.all(m.pair.map(load)).then((res) => {
      if (!c.signal.aborted)
        explain({
          match: m,
          entries: selectEvidence(res.map((v) => v.data)),
          errors: res.map((v) => v.error),
        });
    });
    return () => c.abort();
  }, [m, week, done]);
  function choose(i: number) {
    if (shown || done) return;
    const ok = i === m.winner,
      count = ok ? streak + 1 : 0;
    const history = [...log, { m, hit: ok }];
    select(i);
    chain(count);
    peak(Math.max(best, count));
    update(history);
    playTone(ok, !daily && count >= 3);
    record(
      m,
      ok,
      daily ? 0 : count,
      day,
      daily && history.length === 5 ? history.map((e) => e.hit) : undefined,
    );
  }
  function next() {
    if (!shown || done) return;
    if (last) {
      end(true);
      return;
    }
    select(null);
    used.current.push(idx);
    let pool = deck;
    if (used.current.length === deck.length) {
      used.current = [];
      pool = shuffle(deck).map((q) =>
        Math.random() < 0.5
          ? q
          : { ...q, pair: q.pair.slice().reverse(), winner: 1 - q.winner },
      );
      setDeck(pool);
    }
    index(nextIndex(pool, streak, used.current, endless));
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (done || e.repeat || document.querySelector("dialog[open]")) return;
      if (e.key === "ArrowLeft") choose(0);
      if (e.key === "ArrowRight") choose(1);
      if (
        e.key === "Enter" &&
        shown &&
        !(e.target instanceof HTMLAnchorElement) &&
        !(e.target as HTMLElement)?.closest("header")
      ) {
        e.preventDefault();
        next();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  if (done) return <Results {...{ log, day, daily, mode, best, week }} />;
  const question =
    evidence?.entries.find(Boolean)?.question || m.name + " 관련 질문 종합";
  const qslug = evidence?.entries.find(Boolean)?.slug;
  const linked = qslug ? (
    <a className="inside" href={questionUrl(qslug)}>
      {question}
    </a>
  ) : (
    question
  );
  const [a, b] = m.pair,
    portion = (a.score / (a.score + b.score)) * 100;
  return (
    <section className="arena fight">
      <div className="fighthead">
        <b>
          {daily
            ? "오늘의 5문제　" + (n + Number(!shown)) + "/5"
            : (title ||
                (rise
                  ? "주간 급상승"
                  : endless
                    ? "무한 연승"
                    : "카테고리 대결")) +
              "　" +
              streak +
              "연승"}
        </b>
        {endless && (
          <div className="toggle">
            {[1, 3].map((v) => (
              <button
                key={v}
                aria-pressed={v === lives}
                disabled={!!n}
                onClick={() => setLives(v)}
              >
                {v === 1
                  ? "서든데스"
                  : "♥".repeat(v === lives ? remaining : 3) +
                    "♡".repeat(v === lives ? 3 - remaining : 0)}
              </button>
            ))}
          </div>
        )}
        {!daily && streak >= 3 && (
          <span className="combo" key={streak}>
            {streak}연승!
          </span>
        )}
        {daily && (
          <div className="meter">
            {deck.map((_, i) => {
              const state =
                i < n
                  ? log[i].hit
                    ? "정답"
                    : "오답"
                  : i === n && !shown
                    ? "현재"
                    : "대기";
              return (
                <span key={i} data-state={state} aria-label={state}>
                  {i < n ? (log[i].hit ? "✓" : "×") : ""}
                </span>
              );
            })}
          </div>
        )}
      </div>
      <h1>
        {rise
          ? "지난주보다 AI 순위가 더 많이 오른 쪽은?"
          : "AI 추천 순위가 더 높은 쪽은?"}
      </h1>
      <div className="context">
        <b>
          {m.name} · {m.kind}
        </b>
        　{linked}
      </div>
      <div className="roundSources">
        <Proof week={week} cat={m.key} />
        {m.pair.map((b) => (
          <span key={b.id}>
            <BrandLink b={b} />
            <a href={original("e", b.slug)} target="_blank" rel="noreferrer">
              원문 ↗
            </a>
          </span>
        ))}
      </div>
      <div className="cards" key={n - Number(shown)}>
        {m.pair.map((brand, i) => {
          const [label, sub] = brandLabel(brand.name);
          return (
            <button
              key={brand.id}
              disabled={shown}
              onClick={() => choose(i)}
              className={
                !shown
                  ? ""
                  : m.winner === i
                    ? "correct"
                    : pick === i
                      ? "wrong"
                      : "muted"
              }
            >
              <small>
                {shown
                  ? (pick === i ? "내 선택 · " : "") +
                    (i === m.winner ? "승리" : "패배")
                  : i
                    ? "B　→"
                    : "←　A"}
              </small>
              <h2 title={brand.name}>{label}</h2>
              {sub && <span className="descriptor">({sub})</span>}
              {shown && (
                <div className="points">
                  {rise ? (
                    <>
                      <b className="jump">
                        {brand.previous_rank}위 → {brand.rank}위 ·{" "}
                        {changeLabel(delta(brand))}
                      </b>
                      <span className="secondaryScore">
                        <Roll score={brand.score} />점
                      </span>
                    </>
                  ) : (
                    <>
                      {brand.rank}위 · <Roll score={brand.score} />점
                    </>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>
      {shown ? (
        <>
          {rise ? (
            <Movement pair={m.pair} />
          ) : (
            <div className="tug" aria-label="A와 B 점수 비율">
              <span
                style={{
                  width: portion + "%",
                  background: m.winner === 0 ? "#0f6b4f" : "#d9381e",
                }}
              />
              <span
                style={{
                  flex: 1,
                  background: m.winner === 1 ? "#0f6b4f" : "#d9381e",
                }}
              />
            </div>
          )}
          <div className="verdict" aria-live="polite">
            <b>
              {hit ? "정답!" : "아쉬워요!"}　
              {rise
                ? m.pair[m.winner].previous_rank! -
                  m.pair[m.winner].rank +
                  "계단 상승"
                : "점수 차 " + m.gap.toFixed(1) + "점"}
            </b>
            <ReportLink m={m} />
            <button className="btn red" onClick={next}>
              {last ? "결과 보기" : "다음 문제"}
              <ArrowRight />
            </button>
          </div>
          <div className="analysisGrid">
            <div>
              <h3>4주 순위 · 전주 대비</h3>
              {m.pair.some((v) => v.breaks?.length) && (
                <div className="text-xs">점선은 측정 방식 변경 구간입니다.</div>
              )}
              {m.pair.map((v) => (
                <Spark
                  key={v.id}

                  b={v}
                  max={Math.max(...m.pair.flatMap((p) => p.trend || [1]))}
                />
              ))}
            </div>
            {evidence ? (
              <Models
                pair={m.pair}
                entries={evidence.entries}
                errors={evidence.errors}
              />
            ) : (
              <div>답변 확인 중…</div>
            )}
            <div>
              <h3>대표 질문 · GenRank.com</h3>
              {evidence?.entries[0] &&
              evidence?.entries[1] &&
              evidence.entries[0].question !== evidence.entries[1].question ? (
                <>
                  {evidence.entries.map((e, i) => (
                    <div key={i}>
                      {i ? "B" : "A"} ·{" "}
                      {e?.slug ? (
                        <a className="inside" href={questionUrl(e.slug)}>
                          {e.question}
                        </a>
                      ) : (
                        e?.question
                      )}
                    </div>
                  ))}
                </>
              ) : (
                linked
              )}
              <Links m={m} />
            </div>
          </div>
        </>
      ) : (
        <p>카드를 누르거나 ← → 키로 선택하세요.</p>
      )}
    </section>
  );
}
