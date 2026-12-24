"use client"
import {useState,useEffect} from 'react'
import {simulate,bases,cities,clock,type Plan,type Kind} from '@/lib/battery-model'
import type {catalog,weather} from '@/lib/winter'
import {original} from '@/lib/game'
type Weather=Awaited<ReturnType<typeof weather>>
type Entry={p:Plan;off:number;date:number}
function read():Entry[]{return JSON.parse(localStorage.getItem('winter1')||'[]')}
function download(url:string,name:string){const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)}
function alarm(date:number,minutes:number){if(minutes<=45)return alert("이미 알림 시각을 지났습니다.")
const stamp=(t:number)=>new Date(t).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
download(URL.createObjectURL(new Blob([['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Winter//KO','BEGIN:VEVENT','UID:'+crypto.randomUUID()+'@winter','DTSTAMP:'+stamp(Date.now()),'DTSTART:'+stamp(date+(minutes-45)*60000),'DURATION:PT5M','SUMMARY:예상 방전 45분 전 충전 확인','BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0S','DESCRIPTION:배터리 확인','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')],{type:'text/calendar'})),'battery.ics')}
export function Clock({city,weather:w,data,id}:{city:Plan["city"];weather:Weather;data:Awaited<ReturnType<typeof catalog>>;id?:string}){
const {tabs,rows,tab,week}=data,kind=tab?.kind||"스마트폰",item=rows.find(v=>v.id===id)||rows[0]
const [p,set]=useState<Plan>({city,kind,name:item?.name||kind,power:70,health:90,usage:1.25,outside:80,hours:bases[kind],home:"20:00",manual:w.live?null:-2}),[now,time]=useState(0),[msg,say]=useState('')
useEffect(()=>{try{const last=read()[0];if(!location.search&&last){if(last.p.city!==city){location.replace('/?city='+last.p.city+'&resume=1');return}set({...last.p,manual:w.live?null:-2})}if(location.search.includes('resume=')){const r=read()[Number(new URLSearchParams(location.search).get('resume'))];if(r)set({...r.p,manual:w.live?null:-2})}}catch{}time(Date.now());const timer=setInterval(()=>time(Date.now()),60000);return()=>clearInterval(timer)},[city,w.live])
function change(v:Partial<Plan>){set({...p,...v});say("")}
const r=simulate(p,w.temps,now),cityName=cities[city][0],temp=p.manual??w.temp,unit=p.kind==="전기차"?"km":p.kind==="보조배터리"?"회":"시간"
const headline=clock(r.start+r.off)+" 꺼짐 예상"
async function image(copy:boolean){const c=document.createElement('canvas');c.width=1080;c.height=1350;const g=c.getContext('2d')!;g.fillStyle='#092e40';g.fillRect(0,0,1080,1350);[ "배터리 1%의 배신",cityName+" "+temp+"°C · "+(p.manual===null?"오늘":"수동"),p.name,headline,"상온 대비 "+r.loss+"분 단축",p.home+" 귀가 · "+Math.round(r.left)+"%","GenRank.com "+week+" 측정 · 일반 추정치"].forEach((s,i)=>{g.fillStyle=i===3?'#afffd6':'white';g.font="bold "+(i===3?116:i===6?42:62)+"px sans-serif";g.fillText(s,65,150+i*175,950)});c.toBlob(async b=>{if(!b)return;if(copy)try{await navigator.clipboard.write([new ClipboardItem({"image/png":b})]);say("복사 완료");return}catch{}download(URL.createObjectURL(b),"winter.png")})}
return <><section><div className="line"><b>{cityName}　{temp}°C · {p.manual===null?"실시간":"수동"}</b><span>{p.name}</span></div>
<h1>{now?headline:"오늘 기온으로 보는 방전 시계"}</h1>
<b>{now?r.status+" · "+p.home+" 귀가 "+(r.left?Math.ceil(r.left)+"% 남음":Math.ceil(r.end-r.off)+"분 부족"):"겨울 외출 전 배터리 확인"}</b>
<p>20°C 대비 {r.loss}분 단축 ({r.percent.toFixed(1)}%) · 상온 {clock(r.start+r.normal)}</p>
<svg viewBox="0 0 600 146" role="img" aria-label="분홍은 급방전 위험, 점선은 상온, 민트는 오늘 잔량"><path d="M0 135H600M0 70H600" stroke="#47616b"/>{r.curve.filter(v=>v.risk).map(v=><rect key={v.i} x={590*v.i/r.curve.length} width={590/r.curve.length+0.4} height="136" fill="#ac454d"/>)}{(["room","remaining"] as const).map(k=><polyline key={k} fill="none" stroke={k==="room"?"#bdcacf":"#70ffca"} strokeWidth="4" strokeDasharray={k==="room"?"9 6":undefined} points={r.curve.filter(v=>v.i%4===0||v.i===r.end).map(v=>590*v.i/r.curve.length+","+(135-v[k]*1.3)).join(" ")}/>)}<path d={"M"+590*r.end/r.curve.length+" 0v145"} stroke="#ffd57b" strokeWidth="3"/></svg>
<small>━━ 오늘　┄ 상온　│ 귀가　■ 붉은 영역은 급방전 위험</small></section>
<div className="chips">{Object.entries(cities).map(([s,[n]])=><a key={s} aria-current={s===city} href={"?city="+s+"&c="+(tab?.key||"")+"&id="+(item?.id||"")}>{n}</a>)}</div>
{!w.live&&<aside>실시간 기온 연결 지연 — 수동 기온 슬라이더로 계산 중 · 기본 예시 −2°C <a href="">다시 시도</a></aside>}
<label>현재 잔량 <b>{p.power}%</b><input type="range" min="10" max="100" value={p.power} onChange={e=>change({power:+e.target.value})}/></label>
<div className="chips">{tabs.map(t=><a key={t.key} aria-current={tab===t} href={"?city="+city+"&c="+t.key}>{t.kind}</a>)}</div>
<select aria-label="추천 후보" value={p.name} onChange={e=>change({name:e.target.value})}>{!rows.some(b=>b.name===p.name)&&<option>{p.name}</option>}{rows.map(b=><option key={b.id}>{b.name}</option>)}</select>
<p>측정 주차 {week||"조회 지연"} · <a href={original("c",tab?.key||"")}>GenRank.com 원문 ↗</a> · <a href="https://open-meteo.com/">Open-Meteo ↗</a></p>
<div className="fields"><label>귀가 시각<input type="time" required value={p.home} onChange={e=>e.target.value&&change({home:e.target.value})}/></label>
<label>상온 기준 {unit}<input type="number" min=".1" max="1000" step=".1" value={p.hours} onChange={e=>change({hours:Math.min(1000,Math.max(.1,+e.target.value))})}/></label>
<label>사용 패턴<select value={p.usage} onChange={e=>change({usage:+e.target.value})}>{["대기·연락","지도·내비","영상","촬영","게임"].map((s,i)=><option key={s} value={[.55,1.25,1.1,1.45,1.65][i]}>{s}</option>)}</select></label>
<label>배터리 건강도<select value={p.health} onChange={e=>change({health:+e.target.value})}>{[100,90,80,70].map(n=><option value={n} key={n}>{n}%</option>)}</select></label></div>
<label>야외 노출 {p.outside}%<input type="range" value={p.outside} onChange={e=>change({outside:+e.target.value})}/></label>
<label>수동 기온 {temp}°C<input type="range" min="-25" max="35" value={temp} onChange={e=>change({manual:+e.target.value})}/></label>
{w.live&&<button onClick={()=>change({manual:null})}>예보 복원</button>}
<p>{p.kind==="전기차"?"예상 거리 "+(r.off*40/60).toFixed(1)+"km · 시속 40km":p.kind==="보조배터리"?"추가 충전 "+(r.off/450).toFixed(2)+"회":""} 분야 평균 가정 · 자정 이후 마지막 예보 유지</p>
<h2>외출 준비</h2><button onClick={()=>alarm(now,r.off)}>꺼지기 45분 전 알람 (.ics)</button><button onClick={()=>{try{localStorage.setItem("winter1",JSON.stringify([{p,off:r.off,date:now},...read()].slice(0,30)));say("저장 완료")}catch{say("저장 공간 확인 필요")}}}>내 조합 저장</button><button onClick={()=>image(true)}>이미지 복사</button><button onClick={()=>image(false)}>카드 저장</button><p role="status">{msg}</p>
{["안주머니 보관","저전력 모드 미리 켜기","출발 전 완충"].map(s=><label key={s}><input type="checkbox"/>{s}</label>)}</>}
export function Saved(){const [list,set]=useState<Entry[]>([]),[temps,update]=useState<Record<string,number[]>>({})
useEffect(()=>{try{const entries=read();set(entries);for(const city of new Set(entries.map(e=>e.p.city)))fetch("/api/weather?city="+city).then(r=>r.json()).then(w=>update(prev=>({...prev,[city]:w.temps})))}catch{}},[])
return <>{!list.length&&<p>저장된 외출이 없습니다.</p>}{list.map(({p,date,off},i)=>{const r=temps[p.city]&&simulate({...p,manual:null},temps[p.city],Date.now());return <article key={date}><b>{p.name} · {cities[p.city][0]} · {p.power}% · 건강도 {p.health}%</b><small>{new Date(date).toLocaleString("ko-KR")}</small>{r&&<p>오늘 {clock(r.start+r.off)} 예상 · 이전보다 {Math.abs(Math.round(off-r.off))}분 {off>r.off?"빨리":"늦게"} 꺼져요</p>}<a href={"/?city="+p.city+"&resume="+i}>열기 →</a>{r&&<button onClick={()=>alarm(Date.now(),r.off)}>알람 .ics</button>}<button onClick={()=>{const next=list.filter(v=>v!==list[i]);localStorage.setItem('winter1',JSON.stringify(next));set(next)}}>삭제</button></article>})}</>}