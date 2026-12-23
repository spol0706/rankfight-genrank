"use client";
import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { themes, Match, ratio, brandLabel } from "@/lib/game";
type Stats = {
  total: number;
  hits: number;
  best: number;
  days: Record<string, boolean[]>;
  groups: Record<string, [number, number]>;
  close: Match[];
};
const empty = (): Stats => ({
  total: 0,
  hits: 0,
  best: 0,
  days: {},
  groups: {},
  close: [],
});
function read(): Stats {
  try {
    return {
      ...empty(),
      best: Number(localStorage.getItem("streak") || 0),
      ...JSON.parse(localStorage.getItem("rf.stats") || "{}"),
    };
  } catch {
    return empty();
  }
}
function save(s: Stats) {
  try {
    localStorage.setItem("rf.stats", JSON.stringify(s));
    localStorage.setItem("streak", String(s.best));
    window.dispatchEvent(new Event("record"));
  } catch {}
}
function useStats() {
  const [s, set] = useState(empty);
  useEffect(() => {
    const refresh = () => set(read());
    refresh();
    window.addEventListener("record", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("record", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return s;
}
export function record(
  m: Match,
  hit: boolean,
  streak: number,
  day: string,
  daily?: boolean[],
) {
  const s = read();
  s.total++;
  s.hits += Number(hit);
  s.best = Math.max(s.best, streak);
  const group = themes.find((t) => t.keys.includes(m.key))?.slug ?? "other";
  const count = s.groups[group] ?? [0, 0];
  s.groups[group] = [count[0] + Number(hit), count[1] + 1];
  if (daily) s.days[day] = daily;
  if (hit && ratio(m) <= 0.05) {
    const key = (q: Match) =>
      q.key +
      q.pair
        .map((b) => b.id)
        .sort()
        .join();
    s.close = [m, ...s.close.filter((q) => key(q) !== key(m))]
      .sort((a, b) => ratio(a) - ratio(b))
      .slice(0, 3);
  }
  save(s);
}
const levels = ["링 사이드", "관전자", "판정관", "챔피언", "AI 독심술사"];
const goals = [
  [0, 0],
  [5, 0],
  [15, 50],
  [40, 65],
  [80, 75],
];
function level(s: Stats) {
  const rate = s.total ? (s.hits * 100) / s.total : 0;
  const i = goals.reduce(
    (n, [count, pct], j) => (s.total >= count && rate >= pct ? j : n),
    0,
  );
  const next = goals[i + 1];
  return {
    name: levels[i],
    percent: next
      ? Math.min(
          100,
          (s.total * 100) / next[0],
          next[1] ? (rate * 100) / next[1] : 100,
        )
      : 100,
    hint: next
      ? levels[i + 1] +
        "까지 누적 " +
        next[0] +
        "문제 · 정답률 " +
        next[1] +
        "% 이상"
      : "최고 티어 달성",
  };
}
export function useTier() {
  return level(useStats()).name;
}
export function Strip({ day }: { day: string }) {
  const s = useStats(),
    d = s.days[day];
  return (
    <a className="strip" href="/stats">
      {[
        ["오늘의 5문제", d ? d.filter(Boolean).length + "/5 완료" : "미도전"],
        ["최고 연승", s.best + "승"],
        [
          "누적 정답률",
          s.total ? Math.round((s.hits * 100) / s.total) + "%" : "—",
        ],
        ["내 티어 ↗", level(s).name],
      ].map(([k, v]) => (
        <div key={k}>
          {k}
          <b>{v}</b>
        </div>
      ))}
    </a>
  );
}
export function StatsPage({ day }: { day: string }) {
  const s = useStats(),
    tier = level(s);
  const [ask, set] = useState(false);
  return (
    <section className="stats">
      <h1>내 전적</h1>
      <Strip day={day} />
      <h2>
        {tier.name} · {s.total}문제
      </h2>
      <progress max={100} value={tier.percent} />
      <p>{tier.hint}</p>
      <div className="columns">
        <div>
          <h2>최근 7일</h2>
          {Array.from({ length: 7 }, (_, i) => {
            const date = new Date(Date.parse(day) - i * 86400000)
                .toISOString()
                .slice(0, 10),
              entry = s.days[date];
            return (
              <div className="line" key={date}>
                {date.slice(5)}
                <strong>{entry?.map((v) => (v ? "■" : "□")).join(" ")}</strong>
                {entry ? entry.filter(Boolean).length + "/5" : "미도전"}
              </div>
            );
          })}
        </div>
        <div>
          <h2>테마별 정답률</h2>
          {[...themes, { slug: "other", title: "기타" }].map((t) => {
            const [hit, total] = s.groups[t.slug] || [0, 0];
            return (
              <div key={t.slug} className="line">
                {t.title}
                <progress max={total || 1} value={hit} />
                {total ? Math.round((hit * 100) / total) + "%" : "—"}
              </div>
            );
          })}
        </div>
      </div>
      <h2>맞힌 박빙 대결 TOP 3</h2>
      {s.close.length ? (
        s.close.map((m, i) => (
          <a key={i} className="line" href={"/c/" + encodeURIComponent(m.key)}>
            {m.pair.map((b) => brandLabel(b.name)[0]).join(" vs ")}
            <b>{m.gap.toFixed(1)}점 차</b>
          </a>
        ))
      ) : (
        <p>점수 차가 5% 이내인 대결을 맞히면 기록됩니다.</p>
      )}
      <div className="mt-8 flex gap-4">
        {ask ? (
          <>
            <b>모든 전적을 지울까요?</b>
            <button onClick={() => set(false)}>취소</button>
            <button
              className="underline"
              onClick={() => {
                save(empty());
                set(false);
              }}
            >
              기록 삭제
            </button>
          </>
        ) : (
          <button onClick={() => set(true)}>기록 초기화</button>
        )}
      </div>
    </section>
  );
}
let audio: AudioContext | undefined;
export function playTone(hit: boolean, combo: boolean) {
  try {
    if (localStorage.getItem("rf.mute") === "1") return;
    const ctx = (audio ??= new AudioContext());
    void ctx.resume().catch(() => {});
    const tones = hit
      ? combo
        ? [440, 554, 659, 880]
        : [523, 784]
      : [330, 196];
    tones.forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.075,
        o = ctx.createOscillator(),
        g = ctx.createGain();
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(0.08, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.16);
    });
  } catch {}
}
export function Sound() {
  const [mute, set] = useState(false);
  useEffect(() => {
    try {
      set(localStorage.getItem("rf.mute") === "1");
    } catch {}
  }, []);
  return (
    <button
      className="sound"
      aria-label={mute ? "효과음 켜기" : "효과음 끄기"}
      aria-pressed={mute}
      onClick={() => {
        set(!mute);
        try {
          localStorage.setItem("rf.mute", mute ? "0" : "1");
        } catch {}
      }}
    >
      {mute ? <VolumeX size={19} /> : <Volume2 size={19} />}
    </button>
  );
}
