import { BatteryWarning } from "lucide-react";
import "pretendard/dist/web/variable/pretendardvariable.css";
import "./winter.css";
import { base } from "@/lib/meta";
export const dynamic = "force-dynamic";
export const metadata = {
  metadataBase: new URL(base),
  title: "배터리 1%의 배신",
  description: "영하 출퇴근·등굣길, 보조배터리 없이 버틸지 10초 만에 확인",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <header>
          <a href="/">
            <BatteryWarning /> 배터리 1%의 배신
          </a>
          <a href="/saved">저장함</a>
          <a href="/methodology">계산 근거</a>
        </header>
        <main>{children}</main>
        <footer>
          출처 <a href="https://www.genrank.com/ko-kr">GenRank.com ↗</a> ·
          Open-Meteo · 기종별 실측이 아닌 추정치입니다.
        </footer>
      </body>
    </html>
  );
}
