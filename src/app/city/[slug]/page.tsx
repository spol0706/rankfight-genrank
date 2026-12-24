import {cities,bases,factor} from '@/lib/battery-model'
import {weather} from '@/lib/winter'
import {notFound} from 'next/navigation'
type Props={params:Promise<{slug:string}>}
async function key(p:Props){const {slug}=await p.params;if(!Object.hasOwn(cities,slug))notFound();return slug as keyof typeof cities}
export async function generateMetadata(p:Props){const n=cities[await key(p)][0];return {title:n+" 겨울 배터리 경보",description:n+" 시간별 기온과 예상 사용 시간 감소율"}}
export default async function City(p:Props){const s=await key(p),w=await weather(s),loss=w.temps.reduce((a,t)=>a+100*(1-factor(t)),0)/24
return <><h1>{cities[s][0]} {w.temp}°C</h1>{!w.live&&<aside>예보 지연 · −2°C 예시 <a href="">재시도</a></aside>}<h2>오늘 시간별 기온</h2><section><svg viewBox="0 0 600 180"><polyline stroke="#75ffcc" fill="none" strokeWidth="4" points={w.temps.map((v,i)=>[i*25+10,135-3*v].join(",")).join(" ")}/>{w.temps.map((t,i)=>i%4===0&&<text key={i} x={10+i*25} y="172" fill="white">{i}시 {t}°</text>)}</svg>Open-Meteo · 한국 시간</section><h2>종일 야외 노출 시 평균 손실</h2><p>모든 분야에 같은 저온 계수를 사용합니다.</p>{Object.entries(bases).map(([n,b])=><article key={n}>{n}<b>{loss.toFixed(1)}% 감소</b>{(b*(1-loss/100)).toFixed(1)}{n==="전기차"?"km":n==="보조배터리"?"회":"시간"}</article>)}<a className="chip" href={"/?city="+s}>이 도시로 계산 →</a></>}