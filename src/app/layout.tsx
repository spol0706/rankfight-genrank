import "pretendard/dist/web/variable/pretendardvariable.css"
import "./archive.css"
import {base} from "@/lib/meta"
export const dynamic="force-dynamic"
export const metadata={metadataBase:new URL(base),title:"AI가 잊어버린 해 — 내 세대와 AI 6곳의 기억 편향 지도",description:"출생연도를 고르고 열 살부터 스물아홉 살까지의 기록이 AI 추천에서 차지하는 비중을 확인하세요."}
export default function Layout({children}:{children:React.ReactNode}){
return <html lang="ko"><body><header><a href="/" className="mast"><i/>AI가 잊어버린 해</a><nav><a href="/">기억 연표</a><a href="/saved">보관함</a></nav></header><main>{children}</main><footer>AI가 잊어버린 해 <a href="https://www.genrank.com/ko-kr">GenRank.com ↗</a></footer></body></html>
}
