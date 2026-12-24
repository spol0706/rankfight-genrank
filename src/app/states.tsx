"use client";
import { useEffect, useState } from "react";
export function SlowState() {
  const [slow, set] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => set(true), 1600);
    return () => clearTimeout(id);
  }, []);
  return (
    <div role="status">
      {slow ? (
        <>
          <div className="skeleton" />
          GenRank에서 최신 데이터를 불러오고 있습니다. 잠시만 기다려 주세요...
        </>
      ) : (
        "확인 중…"
      )}
    </div>
  );
}
export function ErrorState({
  error,
  retry,
}: {
  error: string;
  retry?: () => void;
}) {
  return (
    <div className="problem" role="alert">
      <span>{error}</span>
      <button onClick={retry ?? (() => location.reload())}>다시 시도</button>
    </div>
  );
}
export function EmptyState({ category = false }: { category?: boolean }) {
  return (
    <div role="status">
      {category ? (
        <>
          표시할 분야 기록이 없습니다.{" "}
          <a className="go" href="/check">
            인기 후보 보기 →
          </a>
        </>
      ) : (
        "검색 결과가 없습니다. 다른 브랜드명을 입력하거나 아래 인기 후보를 선택해 보세요."
      )}
    </div>
  );
}
