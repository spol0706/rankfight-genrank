import {archive} from "@/lib/archive"
import {fields} from "@/data/era-map"
import {ArchiveView} from "./reader"
import {meta} from "@/lib/meta"
export const metadata=meta("AI가 잊어버린 해 — 내 세대와 AI 6곳의 기억 편향 지도","열 살부터 스물아홉 살까지의 문화와 지식이 AI 추천에서 차지한 비중을 살펴보세요.","/")
type Query=Promise<{field?:string}>
function choose(field?:string){return field&&Object.hasOwn(fields,field)?field as keyof typeof fields:"content-music-pop"}
export default async function Page({searchParams}:{searchParams:Query}){
const field=choose((await searchParams).field)
return <ArchiveView data={await archive(field)} field={field} initial={1995}/>}
