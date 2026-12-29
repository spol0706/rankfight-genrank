"use client"
import {useState,useEffect} from "react"
import {fields,decades,measure,type Row} from "@/data/era-map"
import type {Archive} from "@/lib/archive"
const store="memory-receipts-v1"
type Slip={year:number;field:string;week:string;ratio:string}
function read():Slip[]{try{const data=JSON.parse(localStorage.getItem(store)||"[]");return Array.isArray(data)?data.filter(v=>v&&typeof v.field==="string"&&typeof v.week==="string"&&typeof v.ratio==="string"&&Number.isInteger(v.year)):[]}catch{return []}}
function download(s:Slip){
 const c=document.createElement("canvas");c.width=1080;c.height=1350
 const ctx=c.getContext("2d");if(!ctx)throw Error()
 ctx.fillStyle="#F6F4EF";ctx.fillRect(0,0,1080,1350)
 function line(t:string,y:number,size:number,color="#141414"){ctx!.fillStyle=color;ctx!.font="800 "+size+"px Pretendard Variable, sans-serif";ctx!.fillText(t,72,y,940)}
 line("AI가 잊어버린 해",140,64);line(s.field+"   /   측정 주차 "+s.week,240,38)
 ctx.fillRect(72,300,936,4);line(s.year+"년생",493,136);line((s.year+10)+" — "+(s.year+29)+"년의 추천 점수 비중",610,44);line(s.ratio,888,222,"#C83E2B");ctx.fillRect(72,1000,936,4);line("내 세대 기억 영수증",1120,50);line("출처: GenRank.com",1250,38)
 const a=document.createElement("a");a.href=c.toDataURL("image/png");a.download="memory-"+s.year+"-"+s.week+".png";a.click()
}
export function Saved(){
 const [all,set]=useState<Slip[]>([])
 useEffect(()=>set(read()),[])
 return <><h1>기억 영수증 보관함</h1><p>이 브라우저에 저장한 측정 기록입니다.</p>{!all.length&&<a href="/">첫 영수증 만들기 →</a>}{all.map((s,i)=><article key={i}><a href={"/year/"+s.year+"?field="+Object.keys(fields).find(k=>fields[k as keyof typeof fields]===s.field)}>{s.year}년생　{s.field}　{s.week}</a><b>{s.ratio}</b><button onClick={()=>download(s)}>PNG 저장</button></article>)}</>
}
function totalKnown(rows:Row[]){return rows.some(r=>r.year!==null)}
function percent(n:number|null){return n===null?"집계 불가":n>0&&n<.05?"0.1% 미만":n.toFixed(1)+"%"}
function service(id:string){return /claude|anthropic/i.test(id)?"Claude":/gemini/i.test(id)?"Gemini":/openai|gpt/i.test(id)?"ChatGPT":/naver-ai-mode/i.test(id)?"네이버 AI 모드":/naver/i.test(id)?"네이버 AI 브리핑":/google-ai-mode/i.test(id)?"Google AI 모드":/google/i.test(id)?"Google AI 개요":id}
export function ArchiveView({data:d,field,initial,era}:{data:Archive;field:keyof typeof fields;initial:number;era?:number}){
 const [year,set]=useState(initial),[compare,pair]=useState<number|null>(null),[msg,tell]=useState("")
 const start=era??year+10,end=era?era+9:year+29
 const value=(rows:Row[])=>measure(rows,start,end)
 const score=totalKnown(d.rows)?value(d.rows):null,old=totalKnown(d.prior)?value(d.prior):null
 const total=d.rows.reduce((n,r)=>n+r.score,0)
 const unknown=d.rows.filter(r=>r.year===null).reduce((n,r)=>n+r.score,0)
 const bars=decades.map(y=>({y,v:measure(d.rows,y,y+9)??0,m:measure(d.rows,Math.max(y,start),Math.min(y+9,end))??0,known:d.rows.some(r=>r.year!==null&&r.year>=y&&r.year<y+10)}))
 const sorted=bars.filter(b=>b.known).sort((a,b)=>b.v-a.v),peak=sorted[0],bottom=sorted.at(-1)
 const link="https://www.genrank.com/ko-kr/c/"+field
 const cite=<small>측정 주차 {d.week||"조회 중"}　<a href={link} target="_blank" rel="noopener noreferrer">GenRank 원문 ↗</a></small>
 const scope=d.rows.filter(r=>r.year!==null&&r.year>=start&&r.year<=end)
 const extra="?field="+field
 function chooseYear(y:number){
  set(y)

 }
 function save(){
 const slip={year,field:fields[field],week:d.week,ratio:percent(score)}
 try{download(slip);localStorage.setItem(store,JSON.stringify([slip,...read().filter(x=>x.year!==year||x.week!==d.week||x.field!==slip.field)].slice(0,60)));tell("PNG와 보관함에 저장했습니다.")}catch{tell("저장 권한과 다운로드 설정을 확인하세요.")}
 }
 return <>
 <div className="intro"><h1>{era?era+"년대의 기록":"내 출생연도로 확인하는 AI 6곳의 기억 편향"}</h1>{cite}</div>
 <nav className="tabs">{Object.entries(fields).map(([k,v])=><a key={k} aria-current={field===k?"page":undefined} href={(era?"/era/"+era+"s":"/year/"+year)+"?field="+k}>{v}</a>)}</nav>
 {d.warning&&<p role="status">{d.warning}</p>}{d.issue&&<p role="alert">{d.issue} <a href="">다시 조회</a></p>}
 <div className="spread">
 <div className="birth">{era?<a href="/">출생연도로 보기 ↗</a>:<><label htmlFor="born">출생연도</label><div className="number"><button aria-label="한 해 전" disabled={year===1960} onClick={()=>chooseYear(year-1)}>−</button><output>{year}</output><button aria-label="한 해 뒤" disabled={year===2012} onClick={()=>chooseYear(year+1)}>+</button></div>
 <input id="born" type="range" min="1960" max="2012" value={year} onChange={e=>chooseYear(+e.target.value)}/><div className="ends"><span>1960</span><span>2012</span></div></>}
 </div>
 <div className="result"><div>{start}–{end}년{era?"":" (10~29세)"}의 추천 점수 비중</div>
 <strong>{percent(score)}</strong>
 {end>Number(d.week.slice(0,4))&&d.week&&<small>{d.week.slice(0,4)}년까지 공개된 기록만 반영</small>}
 <p>{peak&&bottom&&peak!==bottom?peak.y+"년대 "+percent(peak.v)+" / "+bottom.y+"년대 "+percent(bottom.v)+(bottom.v>0?"　"+(peak.v/bottom.v).toFixed(1)+"배 차이":"　최저 비중 0%"):"비교할 연대 기록이 부족합니다."}</p>
 <small>{old!==null&&score!==null?"전주 대비 "+(score-old>0?"+":"")+(score-old).toFixed(1)+"%p":"직전 주차 비교 자료 없음"}</small></div></div>
 <div className="timeline" aria-label="연대별 추천 점수 비중">{bars.map(b=><a key={b.y} href={"/era/"+b.y+"s"+extra} className={b.y<=end&&b.y+9>=start?"selected":""}><span>{b.known?percent(b.v):"—"}</span><div className="bar"><i style={{height:100*b.v/(peak?.v||1)+"%"}}><u style={{height:(b.v?100*b.m/b.v:0)+"%"}}/></i></div><b>{b.y}</b></a>)}</div>
 <div className="key"><span>붉은색은 선택 기간의 점수</span><span>미분류 {d.rows.filter(r=>r.year===null).length} / {d.rows.length}건</span></div>
 {!era&&<div className="actions"><button onClick={save} disabled={score===null}>내 세대 기억 영수증 저장 ↓</button><button onClick={()=>pair(compare===null?Math.max(1960,year-10):null)}>다른 연도와 비교하기</button></div>}
 <div aria-live="polite">{msg}</div>
 {compare!==null&&<p><select aria-label="비교할 출생연도" value={compare} onChange={e=>pair(+e.target.value)}>{Array.from({length:53},(_,i)=><option key={i} value={1960+i}>{1960+i}년생</option>)}</select>　{percent(measure(d.rows,compare+10,compare+29))}　{cite}</p>}
 {!era&&<a className="permalink" href={"/year/"+year+extra}>{year}년생 기록 열기 ↗</a>}
 <details><summary>계산 기준과 미분류 기록</summary><p>GenRank.com의 분야 상위 {d.rows.length}개 점수 합계를 분모로 삼습니다. 팝은 대표작 발표, 개념은 논문과 출판, 정치인은 취임이나 주요 사건을 기준으로 한 항목당 하나의 편집 연도입니다. 미분류도 분모에 포함합니다. 대시는 연대 근거가 없는 구간입니다. 낮은 비중은 실제 망각을 뜻하지 않습니다. 아직 오지 않은 해는 계산에 기여하지 않습니다.</p><p>미분류 점수 비중 {percent(total?100*unknown/total:null)}</p>
 <p>{d.rows.filter(r=>!r.year).map(r=><a key={r.id} href={"/entity/"+r.id+extra}>{r.name}　</a>)}</p>{cite}</details>
 <h2>같은 질문, 다른 시대</h2>
 {d.models.length?<><h3>{d.question}</h3><small>{d.sample} 측정　<a target="_blank" rel="noopener noreferrer" href={"https://www.genrank.com/ko-kr/q/"+encodeURIComponent(d.slug)}>질문 원문 ↗</a></small>
 <p>공개된 {d.models.length}개 응답의 전체 언급을 집계했습니다. 막대는 1950년대부터 2020년대까지 각각의 응답에서 가장 많이 언급한 연대를 기준으로 그렸습니다.</p>
 {d.models.map(m=>{const counts=decades.map(y=>({y,n:m.items.filter(i=>i.year!==null&&i.year>=y&&i.year<y+10).length}));const max=Math.max(...counts.map(c=>c.n));return <article key={m.name}><b title={m.name}>{service(m.name)}<small style={{display:"block"}}>분류 {m.items.filter(x=>x.year!==null).length}/{m.items.length}건</small></b><span>{max?counts.filter(c=>c.n===max).map(c=>c.y+"년대").join(", ")+" ("+max+"건)":"미분류"}</span><div className="heat" aria-label={counts.map(c=>c.y+"년대 "+c.n+"건").join(", ")}>{counts.map(c=><em key={c.y} title={c.y+"년대 "+c.n+"건"} style={{height:(max?100*c.n/max:0)+"%"}}/>)}</div><ol>{m.items.slice(0,3).map(x=><li key={x.id}><a href={"/entity/"+encodeURIComponent(x.id)+extra}>{x.name}</a> <small>{x.year??"미분류"}</small></li>)}</ol></article>})}</>:<p>이 분야에서 비교할 수 있는 공개 질문이 없습니다. <a href="">재시도</a></p>}
 <h2>{start}–{end}년 기록</h2>{cite}
 {!scope.length&&<p>이 기간에 분류된 기록이 없습니다.</p>}
 {scope.map(r=><article key={r.id}><b>{r.year}</b><a href={"/entity/"+r.id+extra}>{r.name}</a><span>{r.note}　{r.score.toFixed(2)}점</span></article>)}
 {scope.length>0&&d.models.length>0&&<><h2>이 질문에서 빠진 이름</h2><p>선택 기간의 분야 순위에 들었지만 위 응답 {d.models.length}개에서 한 번도 나오지 않은 후보입니다. 두 측정 시점은 다를 수 있습니다.</p>{cite} <small>{d.sample} 질문 응답　<a href={"https://www.genrank.com/ko-kr/q/"+encodeURIComponent(d.slug)}>질문 원문 ↗</a></small>
 {scope.filter(r=>!d.models.some(m=>m.items.some(i=>i.id===r.id))).slice(0,5).map(r=><article key={r.id}><b>{r.year}</b><a href={"/entity/"+r.id+extra}>{r.name}</a><span>{r.note}</span></article>)}
 {scope.every(r=>d.models.some(m=>m.items.some(i=>i.id===r.id)))&&<p>모든 후보가 한 번 이상 언급됐습니다.</p>}</>}
 <h2>선택 기간 밖의 상위 후보</h2>{cite}
 {d.rows.filter(r=>r.year&&!scope.includes(r)).slice(0,5).map(r=><article key={r.id}><b>{r.year}</b><a href={"/entity/"+r.id+extra}>{r.name}</a><span>{r.note}</span></article>)}
 </>
}
