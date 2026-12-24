"use client";
import { useEffect, useState } from "react";
type Entry = {
  id: string;
  url: string;
  names: string[];
  choice: number;
  memo: string;
  week: string;
  source: string;
};
const key = "rankfight.decisions.v1";
export function read(): Entry[] {
  const rows = JSON.parse(localStorage.getItem(key) || "[]");
  return Array.isArray(rows)
    ? rows.filter(
        (r) =>
          r?.url?.startsWith?.("/compare?") &&
          Array.isArray(r.names) &&
          typeof r.memo === "string",
      )
    : [];
}
export function write(id: string, item?: Entry) {
  const rows = read().filter((r) => r.id !== id);
  if (item) rows.unshift(item);
  localStorage.setItem(key, JSON.stringify(rows));
  window.dispatchEvent(new Event("decisions"));
}
function useList() {
  const [rows, set] = useState<Entry[]>([]),
    [error, fail] = useState(false),
    [ready, loaded] = useState(false);
  useEffect(() => {
    function sync() {
      try {
        set(read());
      } catch {
        fail(true);
      }
    }
    sync();
    loaded(true);
    window.addEventListener("decisions", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("decisions", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return { rows, error, fail, ready };
}
export function SavedBadge() {
  const { rows } = useList();
  return (
    <a className="savedBadge" href="/saved">
      결정함 ({rows.length})
    </a>
  );
}
export function SavedList() {
  const { rows, error, fail, ready } = useList();
  if (!ready) return <p>결정함 확인 중…</p>;
  return (
    <>
      {error && <p role="alert">브라우저 저장 공간을 확인해 주세요.</p>}
      {!error && !rows.length && <p>아직 저장한 결정이 없습니다.</p>}
      {rows.map((r) => (
        <article className="savedRow" key={r.id}>
          <div>
            <h2>{r.names.join(" vs ")}</h2>
            <strong>내 선택 · {r.names[r.choice]}</strong>
            <p>{r.memo}</p>
            <time>{r.week} 측정</time> · <a href={r.source}>GenRank 원문 ↗</a>
          </div>
          <a className="go" href={r.url}>
            다시 비교 →
          </a>
          <button
            onClick={() => {
              try {
                write(r.id);
              } catch {
                fail(true);
              }
            }}
          >
            삭제
          </button>
        </article>
      ))}
    </>
  );
}
