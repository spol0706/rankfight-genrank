"use client";
import { useState } from "react";
export function Mentions({ lookup }: { lookup: () => Promise<string> }) {
  const [result, set] = useState(""),
    [busy, wait] = useState(false);
  if (result.includes(" / ")) return <b>{result}</b>;
  return (
    <>
      <button
        disabled={busy}
        onClick={async () => {
          wait(true);
          try {
            set(await lookup());
          } catch {
            set("연결 실패");
          } finally {
            wait(false);
          }
        }}
      >
        {busy ? "조회 중…" : result ? "다시 조회" : "언급 수 조회"}
      </button>
      {result}
    </>
  );
}
