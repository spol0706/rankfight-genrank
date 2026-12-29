import {notFound} from "next/navigation"
import {fields,decades} from "@/data/era-map"
import {archive} from "@/lib/archive"
import {meta} from "@/lib/meta"
import {ArchiveView} from "../../reader"
type Props={params:Promise<{decade:string}>;searchParams:Promise<{field?:string}>}
async function read({params,searchParams}:Props){
const raw=(await params).decade,key=(await searchParams).field
const n=Number(raw.replace(/s$/,""))
if(!(decades.includes(n)&&raw===n+"s"))notFound()
const field=key&&Object.hasOwn(fields,key)?key as keyof typeof fields:"content-music-pop"
return {n,field,raw}
}
export async function generateMetadata(props:Props){const {n,field,raw}=await read(props);return meta(n+"년대의 AI 기억 지도 — "+fields[field],n+"년대"+"의 추천 비중과 모델별 언급 기록을 확인합니다.","/era/"+raw+"?field="+field)}
export default async function Page(props:Props){const {n,field}=await read(props);return <ArchiveView data={await archive(field)} field={field} initial={1995} era={n}/>}
