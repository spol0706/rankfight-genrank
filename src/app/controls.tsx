"use client";
import { useState, useRef, useEffect } from "react";
import { X } from "lucide-react";
export function Best() {
  const [best, set] = useState(0);
  useEffect(() => {
    const read = () => {
      try {
        set(Number(localStorage.getItem("streak")) || 0);
      } catch {}
    };
    read();
    window.addEventListener("record", read);
    return () => window.removeEventListener("record", read);
  }, []);
  return <strong>{best}승</strong>;
}
export function Help({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className="help"
        aria-label="게임 방법"
        onClick={() => ref.current?.showModal()}
      >
        {children}
      </button>
      <dialog ref={ref}>
        <button
          className="float-right"
          aria-label="닫기"
          onClick={() => ref.current?.close()}
        >
          <X />
        </button>
        <h2>게임 방법</h2>
        <p>
          두 브랜드 중 AI 추천 순위가 더 높은 쪽을 고르세요. 박빙 대결은 두 점수
          차이가 높은 점수의 5% 이내예요.
        </p>
        <p>주간 급상승에서는 지난주보다 순위가 더 많이 오른 쪽이 이깁니다.</p>
        <p>
          오늘의 5문제는 한국 시간 자정에 바뀝니다. 무한 연승에서는 첫 선택 전에
          서든데스나 라이프 3개를 고르세요. 오답은 연승을 끊고 라이프 하나를
          소모해요.
        </p>
        <b>← / → 선택　 Enter 다음 문제</b>
      </dialog>
    </>
  );
}
export function Retry() {
  return (
    <button
      className="underline whitespace-nowrap"
      onClick={() => location.reload()}
    >
      다시 시도
    </button>
  );
}
