"use client";
import { useEffect, useState } from "react";
import { Choice, blind, compareUrl } from "@/lib/game";
import { EmptyState, ErrorState, SlowState } from "../states";
function useCandidates(query: string, delay: number) {
  const [attempt, retry] = useState(0);
  const [result, set] = useState<{
    query: string;
    rows: Choice[];
    error: string;
  }>();
  useEffect(() => {
    if (!query) return;
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const r = await fetch("/api/candidates?" + query, {
          signal: AbortSignal.any([abort.signal, AbortSignal.timeout(15000)]),
        });
        const data = await r.json();
        if (!abort.signal.aborted)
          set({ query, rows: r.ok ? data : [], error: r.ok ? "" : data });
      } catch {
        if (!abort.signal.aborted)
          set({ query, rows: [], error: "연결을 확인해 주세요." });
      }
    }, delay);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [query, delay, attempt]);
  return [
    query && query === result?.query ? result : undefined,
    () => {
      set(undefined);
      retry((n) => n + 1);
    },
  ] as const;
}
function Field({
  side,
  value,
  onChange,
  onPick,
  selected,
  children,
}: {
  side: number;
  value: string;
  onChange: (s: string) => void;
  onPick: (b: Choice) => void;
  selected?: Choice;
  children?: React.ReactNode;
}) {
  const [more, toggle] = useState(false);
  const term = value.trim();
  const query =
    term.length >= 2 && !selected ? "q=" + encodeURIComponent(term) : "";
  const [result, retry] = useCandidates(query, 450);
  return (
    <div>
      <label htmlFor={"candidate" + side}>
        {side ? "B · 비교할 후보" : "A · 첫 번째 후보"}
      </label>
      <input
        id={"candidate" + side}
        autoComplete="off"
        maxLength={100}
        value={value}
        placeholder={side ? "직접 입력하거나 추천에서 선택" : "예) 쿠팡"}
        onChange={(e) => {
          toggle(false);
          onChange(e.target.value);
        }}
      />
      {selected && (
        <button className="chosen" onClick={() => onChange("")}>
          {selected.category} · 선택 해제 ×
        </button>
      )}
      {children}
      <div className="options" aria-live="polite">
        {query ? (
          !result ? (
            <SlowState key={query} />
          ) : result.error ? (
            <ErrorState error={result.error} retry={retry} />
          ) : !result.rows.length ? (
            <EmptyState />
          ) : (
            <>
              {result.rows.slice(0, more ? 10 : 5).map((b) => (
                <button key={b.id} onClick={() => onPick(b)}>
                  <b>{b.name}</b>
                  <span>{b.category}</span>
                </button>
              ))}
              {result.rows.length > 5 && (
                <button
                  className="more"
                  aria-expanded={more}
                  onClick={() => toggle(!more)}
                >
                  {more ? "접기 −" : "더 보기 +"}
                </button>
              )}
            </>
          )
        ) : term.length === 1 && !selected ? (
          "두 글자 이상 입력하세요."
        ) : null}
      </div>
    </div>
  );
}
export function Picker({
  left,
  right,
  children,
}: {
  left: string;
  right: string;
  children?: React.ReactNode;
}) {
  const [names, set] = useState([left, right]),
    [selected, pick] = useState<(Choice | undefined)[]>([]);
  const [a, b] = selected;
  const [rivals, again] = useCandidates(
    a?.key && !names[1]
      ? "id=" + encodeURIComponent(a.id) + "&key=" + encodeURIComponent(a.key)
      : "",
    0,
  );
  function change(i: number, s: string, v?: Choice) {
    const next = [...names],
      choices = [...selected];
    next[i] = s;
    choices[i] = v;
    set(next);
    pick(choices);
  }
  return (
    <div className="picker">
      <div className="split">
        {names.map((name, i) => (
          <Field
            key={i}
            side={i}
            value={name}
            selected={selected[i]}
            onChange={(s) => change(i, s)}
            onPick={(v) => change(i, v.name, v)}
          >
            {i === 1 && a && !name && (
              <div className="chips">
                <b>{a.category} · 인기 라이벌</b>
                {!a.key ? (
                  "다른 후보를 직접 검색하세요."
                ) : !rivals ? (
                  <SlowState />
                ) : rivals.error ? (
                  <ErrorState error={rivals.error} retry={again} />
                ) : rivals.rows.length ? (
                  rivals.rows.map((v) => (
                    <button key={v.id} onClick={() => change(1, v.name, v)}>
                      {v.name}
                    </button>
                  ))
                ) : (
                  "다른 후보를 직접 검색하세요."
                )}
              </div>
            )}
          </Field>
        ))}
      </div>
      {a &&
        b &&
        (a.id === b.id ? (
          <p>서로 다른 후보를 골라 주세요.</p>
        ) : (
          <>
            <a
              className="btn red"
              href={compareUrl(a.id, b.id, a.key === b.key ? a.key : "")}
            >
              내 기준으로 편향 비교 →
            </a>
            <a
              className="go"
              href={blind(a.id, b.id, a.key === b.key ? a.key : "")}
            >
              먼저 내 예상을 체크하고 AI 편향 보기 →
            </a>
          </>
        ))}
      {!b && children}
    </div>
  );
}
