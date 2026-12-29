import {profile,weeks,origin} from "@/lib/archive"
import {reason} from "@/lib/genrank-cache"
import {meta} from "@/lib/meta"
import {eras} from "@/data/era-map"
import {notFound} from "next/navigation"
type Props={params:Promise<{id:string}>}
async function record(props:Props){const {id}=await props.params;if(!/^[a-f0-9-]{36}$/i.test(id))notFound()
try{const {dates,message}=await weeks();const p=await profile(id,dates[0]);return {p,message,week:dates[0],id}}catch(e){return {message:reason(e),id}}}
export async function generateMetadata(props:Props){const {p,id}=await record(props);return meta((p?.entity.name??"조회 지연")+"의 AI 언급 기록","모델별 질문 언급률과 주간 순위 기록을 확인합니다. "+(p?.entity.name??""),"/entity/"+id)}
export default async function Page(props:Props){
const {p,message,week}=await record(props)
if(!p)return <p>{message} <a href="">재시도</a></p>
const name=p.entity.name,mark=eras[name]
return <><h1>{name}</h1><p>{mark?mark.join("년  "):"연대 미분류"}</p>{message}<small>측정 주차 {week}　<a href={origin+"/e/"+encodeURIComponent(p.entity.slug)} target="_blank" rel="noopener noreferrer">GenRank 원문 ↗</a></small>
<h2>질문별 언급 기록</h2>{!p.questions.length&&<p>공개 질문이 없습니다.</p>}
{p.questions.slice(0,6).map(q=><section key={q.slug}><h3><a href={origin+"/q/"+encodeURIComponent(q.slug)} target="_blank" rel="noopener noreferrer">{q.text} ↗</a></h3><small>{week} 기준 최근 4주</small>{q.models.filter(m=>m.trials>0).sort((a,b)=>b.mentions/b.trials-a.mentions/a.trials).slice(0,6).map(m=><article key={m.model_id}><span>{m.model_id}</span><b>{m.mentions}/{m.trials}회</b></article>)}</section>)}
<h2>주차별 분야 순위</h2>{!p.trend?.length&&<p>순위 이력이 없습니다.</p>}{p.trend?.map(t=><section key={t.category.key}><a href={origin+"/c/"+t.category.key} target="_blank" rel="noopener noreferrer">{t.category.name_ko} ↗</a>{t.points.map(v=><article key={v.week_start}>{v.week_start} <b>{v.rank}위</b></article>)}</section>)}</>}
