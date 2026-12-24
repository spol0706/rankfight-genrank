import "./globals.css";
import "./v2.css";
import "./v3.css";
import "./v4.css";
import { SavedBadge } from "./saved/list";
import { Sound } from "./records";
import "@fontsource/barlow-condensed/latin-800-italic.css";
import "pretendard/dist/web/variable/pretendardvariable.css";
import { edition } from "@/lib/data";
import { source } from "@/lib/game";
import { HelpCircle, Trophy } from "lucide-react";
import { Help, Best } from "./controls";
import { base } from "@/lib/meta";
export const dynamic = "force-dynamic";
export const metadata = {
  description:
    "AI 추천 편향 검증기 — 결제·방문 전 30초, 내 기준으로 다시 따져 보기",
  metadataBase: new URL(base),
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { week, warning } = await edition();
  return (
    <html lang="ko">
      <body>
        <header>
          <div className="wrap flex items-center justify-between">
            <a href="/" className="logo">
              <i>R</i>RANK<span>FIGHT</span>
            </a>
            <div className="flex items-center gap-5">
              <SavedBadge />
              <a href="/stats" className="recordLink flex items-center gap-2">
                <Trophy size={18} />
                최고 연승 <Best />
              </a>
              <a className="deskCheck" href="/check">
                후보 검색
              </a>
              <Sound />
              <Help>
                <HelpCircle size={19} />
                게임 방법
              </Help>
            </div>
          </div>
        </header>
        <main className="wrap">
          {warning && (
            <p className="cacheNotice" role="status">
              {warning} {week} 측정
            </p>
          )}
          {children}
        </main>
        <footer className="wrap">
          <div>
            측정 주차 {week || "확인 불가"}　·　
            <a href={source} target="_blank" rel="noreferrer">
              출처: GenRank.com ↗
            </a>
          </div>
          AI가 추천한 순위는 품질이나 판매 순위가 아닙니다.
        </footer>
        <nav className="dock">
          <a href="/">홈</a>
          <a href="/check">후보 검색</a>
          <a href="/daily">오늘의 5문제</a>
          <a href="/stats">내 전적</a>
        </nav>
      </body>
    </html>
  );
}
