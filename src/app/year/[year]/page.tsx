import {notFound} from "next/navigation"
import {fields,decades} from "@/data/era-map"
import {archive} from "@/lib/archive"
import {meta} from "@/lib/meta"
import {ArchiveView} from "../../reader"
type Props={params:Promise<{year:string}>;searchParams:Promise<{field?:string}>}
async function read({params,searchParams}:Props){
const raw=(await params).year,key=(await searchParams).field
const n=Number(raw.replace(/s$/,""))
if(!(Number.isInteger(n)&&n>=1960&&n<=2012&&String(n)===raw))notFound()
const field=key&&Object.hasOwn(fields,key)?key as keyof typeof fields:"content-music-pop"
return {n,field,raw}
}
export async function generateMetadata(props:Props){const {n,field,raw}=await read(props);return meta(n+"년생의 AI 기억 지도 — "+fields[field],(n+10)+"년부터 "+(n+29)+"년까지"+"의 추천 비중과 모델별 언급 기록을 확인합니다.","/year/"+raw+"?field="+field)}
export default async function Page(props:Props){const {n,field}=await read(props);return <ArchiveView data={await archive(field)} field={field} initial={n} />}
