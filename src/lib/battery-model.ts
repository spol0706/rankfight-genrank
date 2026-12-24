export const points=[[-25,.38],[-20,.45],[-10,.64],[-5,.74],[0,.83],[10,.94],[20,1]]
export function factor(t:number){for(const [i,[x,y]] of points.entries()){if(t<=x){if(!i)return y;const [a,b]=points[i-1];return b+(y-b)*(t-a)/(x-a)}}return 1}
export const cities={seoul:["서울",37.5665,126.978],daegu:["대구",35.8714,128.6014],busan:["부산",35.1796,129.0756],incheon:["인천",37.4563,126.7052],daejeon:["대전",36.3504,127.3845],gwangju:["광주",35.1595,126.8526],gangneung:["강릉",37.7519,128.8761],jeju:["제주",33.4996,126.5312]} as const
export const bases={"스마트폰":7.5,"노트북":9,"이어폰":6,"보조배터리":1.6,"스마트워치":24,"전기차":420,"태블릿":9}
export type Kind=keyof typeof bases
export type Plan={city:keyof typeof cities;kind:Kind;name:string;power:number;health:number;usage:number;outside:number;hours:number;home:string;manual:number|null}
export function simulate(p:Plan,temps:number[],now:number){
const local=new Date(now+32400000),start=local.getUTCHours()*60+local.getUTCMinutes(),[h,m]=p.home.split(":").map(Number),end=(h*60+m-start+1440)%1440||1440
const full=p.hours*(p.kind==="전기차"?1/40:p.kind==="보조배터리"?7.5:1)*60*p.health/100/p.usage
const normal=full*p.power/100
let remaining=p.power,off=0
const curve=[]
for(let i=0;i<=Math.ceil(Math.max(normal,end));i++){
const temp=p.manual??temps[Math.min(temps.length-1,Math.floor((start+i)/60))]??-2
curve.push({i,temp,remaining,room:Math.max(0,p.power-i*100/full),risk:p.outside>0&&temp<=-5&&remaining<=15&&remaining>0})
if(remaining>0){const cost=100/full/factor(20+(temp-20)*p.outside/100);off=i+Math.min(1,remaining/cost);remaining=Math.max(0,remaining-cost);if(remaining<1e-8)remaining=0}
}
const left=curve[end].remaining
return {start,end,curve,off,normal,left,loss:Math.round(normal-off),percent:100*(1-off/normal),status:left>=29.999999?"여유":left>0?"주의":"꺼짐"}
}
export function clock(minutes:number){const n=Math.round(minutes);return (n>=1440?"+"+Math.floor(n/1440)+"일 ":"")+String(Math.floor(n/60)%24).padStart(2,"0")+":"+String(n%60).padStart(2,"0")}