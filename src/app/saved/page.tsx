import {Saved} from "../reader"
import {meta} from "@/lib/meta"
export const metadata=meta("기억 영수증 보관함","이 브라우저에 저장한 출생연도별 AI 추천 점수 비중을 다시 확인합니다.","/saved")
export default function Page(){return <Saved/>}