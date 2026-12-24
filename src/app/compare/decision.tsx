"use client";
import { useState, useEffect } from "react";
import {
  decode,
  encode,
  reminder,
  scores,
  type Settings,
  type Metric,
  type sourceStats,
} from "@/lib/weights";
import { compareUrl, original, questionUrl } from "@/lib/game";
import { read, write } from "../saved/list";
import { Share } from "../share";
type Candidate = {
  id: string;
  slug: string;
  name: string;
  rank: number;
  source: ReturnType<typeof sourceStats>;
  rise: string;
};
type Topic = { text: string; slug: string; rows: Metric[] };
const presets = {
  balanced: "균형",
  review: "블로그·후기 중심",
  reference: "공식·언론·백과 중심",
};
function pct(x: number | null) {
  return x === null ? "없음" : (x * 100).toFixed(1) + "%";
}
export function Decision({
  pair,
  topics,
  week,
  cat,
  initial,
  slug,
  children,
}: {
  pair: Candidate[];
  topics: Topic[];
  week: string;
  cat: string;
  initial: string;
  slug: string;
  children: React.ReactNode;
}) {
  const [topic, choose] = useState(
    topics.find((t) => t.slug === slug) ?? topics[0],
  );
  const rows = topic?.rows ?? [];
  const [settings, set] = useState(() => decode(initial, rows));
  const { preset, weights } = settings;
  const names = pair.map((p) => p.name),
    sources = pair.map((p) => p.source);
  const base = compareUrl(pair[0].id, pair[1].id, cat);
  const [choice, select] = useState<number | null>(null),
    [memo, note] = useState(""),
    [status, notify] = useState(""),
    [link, copy] = useState("");
  function path(s: Settings, t?: Topic) {
    return base + "&" + new URLSearchParams({ q: t?.slug || "", w: encode(s) });
  }
  useEffect(() => {
    try {
      const saved = read().find((r) => r.id === base);
      if (saved) {
        select(saved.choice);
        note(saved.memo);
      }
    } catch {}
  }, [base]);
  function update(s: Settings, t = topic) {
    set(s);
    choose(t);
    notify("");
    copy("");
    window.history.replaceState(null, "", path(s, t));
  }
  const result = scores(rows, sources, settings);
  const winner =
    result && result[0] !== result[1] ? (result[0] > result[1] ? 0 : 1) : null;
  const verdict =
    winner === null
      ? result
        ? "공동 1위"
        : "이 항목은 데이터 없음"
      : names[winner] + " 1위";
  const url = () =>
    new URL(
      path(settings, topic),
      process.env.NEXT_PUBLIC_SITE_URL || location.origin,
    ).href;
  function save() {
    if (choice === null) return;
    try {
      write(base, {
        id: base,
        url: path(settings, topic),
        names,
        choice,
        memo,
        week,
        source: original("c", cat),
      });
      notify("저장됨 ✓");
    } catch {
      notify("저장 실패 · 브라우저 저장 공간을 확인하세요.");
    }
  }
  const [downloaded, showDownload] = useState(false);
  function calendar() {
    const file = reminder(
      new Date(),
      names.join(" vs ") + " 다시 확인",
      [
        week + " 측정",
        ...pair.map((p) => p.name + " " + p.rank + "위"),
        topic?.text || "결제 조건과 최신 후기를 확인했나요?",
      ].join("\n"),
      url(),
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([file], { type: "text/calendar;charset=utf-8" }),
    );
    a.download = "rankfight.ics";
    a.click();
    showDownload(true);
    setTimeout(() => showDownload(false), 3000);
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  const term = choice === null ? "" : encodeURIComponent(names[choice]);
  return (
    <>
      <section className="trust">
        <h2>내 신뢰 기준 맞추기</h2>
        {topic ? (
          <>
            <label>
              공통 질문 · 최근 4주
              <select
                value={topic.slug}
                onChange={(e) => {
                  const t = topics.find((t) => t.slug === e.target.value)!;
                  update(decode(encode(settings), t.rows), t);
                }}
              >
                {topics.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.text}
                  </option>
                ))}
              </select>
            </label>
            <a href={questionUrl(topic.slug)}>질문별 응답 →</a>　
            <a href={original("q", topic.slug)}>GenRank 원문 ↗</a>
          </>
        ) : (
          <p>공통 질문이 없어 개인 점수를 계산할 수 없습니다.</p>
        )}
        <div className="mobileResult">
          <b>{verdict}</b>
          <div>
            {names.map((name, i) => (
              <span key={i}>
                {i ? "B" : "A"} · {name} {result?.[i].toFixed(1)}
              </span>
            ))}
          </div>
        </div>
        <div className="tools">
          <div>
            <div className="weightRow">
              <b>모델 · 언급률</b>
              <b>A / B</b>
              <b>제외 · 기본 · 중요</b>
            </div>
            {rows.map(({ name, rates }) => (
              <label className="weightRow" key={name}>
                <strong>{name === "GPT" ? "ChatGPT" : name}</strong>
                <span>{rates.map(pct).join(" / ")}</span>
                {rates.includes(null) ? (
                  <span>이 항목은 데이터 없음</span>
                ) : (
                  <span>
                    <input
                      type="range"
                      aria-label={name + " 중요도"}
                      min="0"
                      max="2"
                      step="1"
                      value={weights[name]}
                      onChange={(e) =>
                        update({
                          ...settings,
                          weights: {
                            ...weights,
                            [name]: Number(e.target.value),
                          },
                        })
                      }
                    />
                    <b>{weights[name]}</b>
                  </span>
                )}
              </label>
            ))}
            <button
              className="resetWeight"
              onClick={() => update(decode("", rows))}
            >
              기본값 복원 ↺
            </button>
          </div>
          <div className="trustVerdict">
            <small>MY RANK · {week} 측정</small>
            <h3 aria-live="polite">{verdict}</h3>
            {winner !== null && pair[winner].rank > pair[1 - winner].rank && (
              <strong>GenRank 순위 역전</strong>
            )}
            {pair.map((p, i) => (
              <div key={p.id}>
                <b>
                  {i ? "B" : "A"} · {p.name}　원순위 {p.rank}위
                </b>
                <div className="trustMeter">
                  <i style={{ width: (result?.[i] ?? 0) + "%" }} />
                </div>
                {result ? result[i].toFixed(1) + "점" : "산출 불가"}
                {preset !== "balanced" &&
                  " · 출처 비중 " + pct(p.source?.[preset] ?? null)}
              </div>
            ))}
            {!result && (
              <p>
                양쪽에 기록이 있는 모델을 하나 이상 켜고 출처가 없으면 균형을
                선택하세요.
              </p>
            )}
          </div>
        </div>
        <div className="switches">
          {(Object.keys(presets) as Settings["preset"][]).map((k) => (
            <button
              key={k}
              aria-pressed={preset === k}
              onClick={() => update({ ...settings, preset: k })}
            >
              {presets[k]}
            </button>
          ))}
        </div>
        <p>
          균형은 모델 언급률의 가중평균입니다. 다른 기준은 언급률 80%와 브랜드
          전체의 해당 출처 비중 20%를 합산합니다. 후기 유형은
          블로그·커뮤니티·유튜브를 포함합니다.
        </p>
      </section>
      <h2>AI 편향 경보</h2>
      <p>
        공개 도메인별 인용 답변 수의 합계 기준입니다. 출처 집중만으로 광고
        여부를 판단할 수 없습니다.
      </p>
      {pair.map((p, i) => {
        const list = rows
            .filter((r) => r.rates[i] !== null)
            .sort((a, b) => b.rates[i]! - a.rates[i]!),
          hi = list[0],
          lo = list.at(-1);
        return (
          <article className="warning" key={p.id}>
            <h3>{p.name}</h3>
            <p>
              출처 독점도 ·{" "}
              {p.source
                ? p.source.domains.join(" + ") + " " + pct(p.source.share)
                : "이 항목은 데이터 없음"}
            </p>
            <p>
              모델 갈림 ·{" "}
              {hi && lo && list.length > 1
                ? hi.name +
                  " " +
                  pct(hi.rates[i]) +
                  " vs " +
                  lo.name +
                  " " +
                  pct(lo.rates[i]) +
                  " · " +
                  ((hi.rates[i]! - lo.rates[i]!) * 100).toFixed(1) +
                  "%p"
                : "이 항목은 데이터 없음"}
            </p>
            {p.rise && <b>{p.rise}</b>}
            <a href={original("e", p.slug)}>{week} 측정 · GenRank 원문 ↗</a>
          </article>
        );
      })}
      {children}
      <section className="nextSteps" id="actions">
        <small>DECISION / 30 SEC</small>
        <h2>다음 단계 바로 실행</h2>
        <h3>최종 후보 확정</h3>
        <div className="switches">
          {names.map((n, i) => (
            <button
              key={i}
              aria-pressed={choice === i}
              onClick={() => {
                select(i);
                notify("");
              }}
            >
              {n}
            </button>
          ))}
        </div>
        <input
          aria-label="결정 메모"
          placeholder="선택한 이유 한 줄 (선택 사항)"
          value={memo}
          maxLength={140}
          onChange={(e) => {
            note(e.target.value);
            notify("");
          }}
        />
        <button disabled={choice === null} className="btn red" onClick={save}>
          {status || "결정함에 저장"}
        </button>
        　<a href="/saved">결정함 열기 →</a>
        {choice === null ? (
          <p>후보를 선택하면 가격·지도·후기 링크가 열립니다.</p>
        ) : (
          <div className="switches">
            {[
              [
                "네이버 쇼핑",
                "https://search.shopping.naver.com/search/all?query=" + term,
              ],
              ["카카오맵", "https://map.kakao.com/?q=" + term],
              [
                "최근 후기",
                "https://www.google.com/search?tbs=qdr:m&q=" + term + "+후기",
              ],
            ].map(([title, href]) => (
              <a href={href} target="_blank" rel="noreferrer" key={title}>
                {title} ↗
              </a>
            ))}
          </div>
        )}
        <div className="switches">
          <button onClick={calendar}>
            {downloaded
              ? "일정 파일 다운로드 ✓"
              : "내일 다시 확인 일정 저장 (.ics)"}
          </button>
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url());
                copy("복사됨!");
              } catch {
                copy(url());
              }
            }}
          >
            내 기준 URL 복사
          </button>
        </div>
        <output>{link}</output>
        <Share
          day={week}
          label={"내 기준 · " + verdict}
          tier=""
          mark=""
          hits={[]}
          report={pair.flatMap((p, i) => [
            p.name +
              " · " +
              (result ? result[i].toFixed(1) + "점" : "산출 불가"),
            "GenRank " + p.rank + "위 · " + presets[preset],
          ])}
        />
      </section>
    </>
  );
}
