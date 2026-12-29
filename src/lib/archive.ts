import {api,previousRuns,reason} from "./genrank-cache";
import {cache} from "react";
import {fields,eras,type Row} from "@/data/era-map";
export const origin="https://www.genrank.com/ko-kr";
type Run={scope:string;week_start:string;status:string};
type Question={slug:string;text:string;models:{model_id:string;mentions:number;trials:number}[];status:string};
type Profile={entity:{name:string;slug:string;id:string};questions:Question[];trend:{category:{key:string;name_ko:string};points:{week_start:string;rank:number}[]}[]};
export const weeks=cache(async()=>{
 let message="";
 const d=await api<{runs:Run[]}>("runs").catch(async e=>{const old=await previousRuns();if(!old)throw e;message=reason(e)+" 직전 기록입니다.";return old as {runs:Run[]}});
 const dates=[...new Set(d.runs.filter(r=>r.status==="completed"&&r.scope==="national").map(r=>r.week_start))].sort().reverse();
 if(!dates.length)throw new Error();
 if(Date.parse(dates[0])<Date.now()-10*86400000 || d.runs.some(v=>v.week_start>dates[0]))message+=" 새 주차가 지연되어 마지막 완료 주차를 표시합니다.";
 return {dates,message}
})
export const profile=cache(async(id:string,week:string)=>api<Profile>("entities/"+encodeURIComponent(id)+"/overview",week))
export const list=cache(async(key:string,week:string)=>{
 const data=await api<{rankings:Row[]}>("categories/"+encodeURIComponent(key)+"/rankings?week="+week+"&limit=50",week)
 return data.rankings.filter(b=>b.name&&b.id&&Number.isFinite(b.score)&&b.score>=0).map(b=>{
 const mark=Object.hasOwn(eras,b.name)?eras[b.name]:undefined;
 return {name:b.name,id:b.id,slug:b.slug,rank:b.rank,score:b.score,year:mark?.[0]??null,note:mark?.[1]??"미분류"}
 })
})
export type Model={name:string;items:{name:string;id:string;rank:number;year:number|null}[]}
export const archive=cache(async(key:string)=>{
 let week="",warning="",question="",slug="",sample="",issue="";
 let rows:Row[]=[],prior:Row[]=[],models:Model[]=[];
 try{
 const {dates,message}=await weeks();week=dates[0];warning=message;
 const cats=await api<{categories:{key:string}[]}>("categories?limit=1000",week);
 if(!Object.hasOwn(fields,key)||!cats.categories.some(c=>c.key===key))throw Error();
 rows=await list(key,week);
 if(dates[1]&&Date.parse(week)-Date.parse(dates[1])===604800000)prior=await list(key,dates[1]).catch(()=>[]);
 const target=rows.find(r=>r.year!==null)??rows[0];
 if(!target)throw new Error();
 const d=await profile(target.id,week);
 const pattern=key==="content-music-pop"?/팝 스타|팝 가수|팝 아티스트/:key==="concepts"?/이론|과학|성격|심리|개념|발견/:/정치|지도자|외교/;
 const qs=d.questions.filter(q=>q.status!=="retired"&&pattern.test(q.text)&&q.models.length).sort((a,b)=>Math.abs(a.models.length-6)-Math.abs(b.models.length-6));
 for(const q of qs.slice(0,2)){
 const result=await api<{week_start:string;responses:{model_id:string;status:string;week_start:string;entities:{name:string;id:string;rank:number}[]}[]}>("questions/"+encodeURIComponent(q.slug)+"/results",week)
 if(!Array.isArray(result.responses)||!result.week_start)continue;
 const seen=new Set<string>();
 const answers=result.responses.filter(v=>v.status==="ok"&&v.week_start===result.week_start&&v.entities.length&&!seen.has(v.model_id)&&seen.add(v.model_id))
 if(answers.length<=models.length)continue;
 question=q.text;slug=q.slug;sample=result.week_start;
 models=answers.slice(0,6).map(v=>({name:v.model_id,items:v.entities.slice().sort((a,b)=>a.rank-b.rank).map(e=>({id:e.id,name:e.name,rank:e.rank,year:rows.find(b=>b.id===e.id)?.year??(Object.hasOwn(eras,e.name)?eras[e.name][0]:null)}))}))
 if(models.length===6)break
 }
 }catch(e){issue=reason(e)}
 if(rows.length&&!models.length&&!issue)warning+=" 질문 응답이 비어 있습니다."
 return {week,warning,rows,prior,question,slug,sample,models,issue}
})
export type Archive=Awaited<ReturnType<typeof archive>>
