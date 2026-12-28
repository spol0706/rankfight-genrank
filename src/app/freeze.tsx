import {useLayoutEffect,useRef} from "react";
import {simulate,clock,type Plan} from "@/lib/battery-model";
import {gsap} from "gsap";
import {ScrollTrigger} from "gsap/ScrollTrigger";
import Lenis from "lenis";
import * as THREE from "three";
import {RoundedBoxGeometry} from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import "./freeze.css";

export function Freeze({plan,baseline:preview,result:rescued,degree,city,controls,checks,onToggle}:{checks:number[];onToggle:(i:number)=>void;controls:React.ReactNode;plan:Plan;baseline:ReturnType<typeof simulate>;result:ReturnType<typeof simulate>;degree:number;city:string}){
 const root=useRef<HTMLElement>(null);
 const outage=rescued.off<=rescued.end;
 const gap=Math.ceil(rescued.end-rescued.off);
 const current=useRef({preview,degree,checks,rescued});
 current.current={preview,degree,checks,rescued};
 const refresh=useRef(()=>{});
 useLayoutEffect(()=>{refresh.current()},[plan,degree,checks,preview,rescued]);
 useLayoutEffect(()=>{
 const el=root.current!;
 const canvas=el.querySelector("canvas")!;
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
 let gl:WebGL2RenderingContext|null=null;
 if(!reduced)try{gl=canvas.getContext("webgl2",{alpha:true,antialias:true,preserveDrawingBuffer:true})}catch{gl=null}
 function fallback(){el.dataset.rendered="static";el.classList.add("still");el.dataset.phase="ride";canvas.style.display="none";el.querySelector(".level")!.textContent=current.current.preview.curve[0].remaining+"%";el.querySelector(".hour")!.textContent=clock(current.current.preview.start);el.style.setProperty("--charge",current.current.preview.curve[0].remaining+"%");el.style.setProperty("--travel","0")}
 if(!gl){fallback();refresh.current=fallback;return ()=>{refresh.current=()=>{}}}
 gsap.registerPlugin(ScrollTrigger);
 let renderer:THREE.WebGLRenderer;
 try{renderer=new THREE.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})}catch{fallback();refresh.current=fallback;return}
 renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<800?1.5:2));
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,1,.1,50);
 camera.position.z=6.5;
 const studio=new THREE.Scene();
 const panel=new THREE.PlaneGeometry(1,1);
 const light=new THREE.MeshBasicMaterial({color:new THREE.Color(3,3.5,4),side:THREE.DoubleSide});
 for(const x of [-2,2]){
   const strip=new THREE.Mesh(panel,light);
   strip.position.set(x,0,1);
   strip.scale.set(.7,6,1);
   strip.lookAt(0,0,0);
   studio.add(strip);
 }
 const pmrem=new THREE.PMREMGenerator(renderer);
 const reflection=pmrem.fromScene(studio,0,.1,10,{size:256});
 scene.environment=reflection.texture;
 pmrem.dispose();panel.dispose();light.dispose();
 const phone=new THREE.Group();phone.rotation.set(.06,-.14,0);scene.add(phone);
 const shell=new THREE.Mesh(new RoundedBoxGeometry(1.52,3.1,.19,6,.16),new THREE.MeshStandardMaterial({color:0x8394a5,metalness:.55,roughness:.3}));
 phone.add(shell);
 const rim=new THREE.Mesh(new RoundedBoxGeometry(1.49,3.07,.09,7,.045),new THREE.MeshBasicMaterial({color:0x040e1c}));
 rim.position.z=.065;phone.add(rim);
 scene.add(new THREE.HemisphereLight(0xffffff,0x254466,2));
 const sun=new THREE.DirectionalLight(0xffffff,3);sun.position.set(-4,3,3);scene.add(sun);
 const ice=new THREE.ShaderMaterial({uniforms:{frost:{value:0}},vertexShader:`varying vec2 v;void main(){v=position.xy/vec2(1.44,3.02);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
 varying vec2 v;uniform float frost;
 float noise(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);vec4 h=fract(sin(dot(a,vec2(17.13,78.73))+vec4(0.,17.13,78.73,95.86))*43758.54);return mix(mix(h.x,h.y,b.x),mix(h.z,h.w,b.x),b.y);}
 void main(){vec2 p=v*vec2(1.,2.1);float n=noise(p*8.)*.5+noise(p*24.)*.3+noise(p*85.)*.2;
 float edge=length(pow(abs(v)*2.,vec2(4.)));
 float a=smoothstep(.5,1.12,edge+n*.24+frost*.34-.21)*frost;
 vec3 col=mix(vec3(.016,.046,.085),vec3(.065,.18,.29),v.y+.5);
 float ridge=.045+.16*sin(p.x*5.)+.07*sin(14.*p.x)+.06*noise(vec2(p.x*55.,3.));
 float sky=smoothstep(-.67,.52,p.y);
 col=mix(vec3(.44,.73,.91),vec3(.012,.055,.14),sky);
 col+=.19*pow(max(0.,1.-length(p-vec2(-.24,.49))*3.),3.);
 col+=step(.993,noise(p*140.))*.56;
 for(int j=0;j<4;j++){
 float k=float(j);
 float peak=ridge-.25-.14*k+.15*sin(7.*p.x+k*2.)+.075*noise(vec2(p.x*24.,k));
 if(p.y<peak)col=mix(vec3(.17,.43,.62),vec3(.008,.034,.08),k*.32)+vec3(.29,.39,.43)*smoothstep(peak-.08,peak,p.y)*n;
 }
 float crystals=noise(p*185.+n*3.);
 a=clamp(a*(.62+.4*n+.18*crystals),0.,1.);
 col+=.10*smoothstep(.28,.53,v.x-v.y);
 gl_FragColor=vec4(mix(col,vec3(.863,.933,1.),a)+vec3(.07)*smoothstep(.94,1.,edge),1.);}`});
 const screen=new THREE.Mesh(new RoundedBoxGeometry(1.44,3.02,.05,6,.025),ice);screen.position.z=.12;phone.add(screen);
 const resize=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();draw()};
 const rig={progress:0};
 let progress=0,frame=0,last=0,stopped=false;
 function tick(ms:number){
 frame=0;
 progress=THREE.MathUtils.damp(progress,rig.progress,14,Math.min(.1,(ms-last)/1000));
 last=ms;
 if(Math.abs(progress-rig.progress)<.0001)progress=rig.progress;
 draw();
 if(progress!==rig.progress)frame=requestAnimationFrame(tick);
 }
 function lost(e:Event){e.preventDefault();stopped=true;cancelAnimationFrame(frame);fallback()}
 canvas.addEventListener("webglcontextlost",lost);
 function draw(){
 if(stopped){fallback();return}
 const {rescued:r,degree:t}=current.current;
 const travel=Math.min(1,progress/.64);
 const minute=Math.round(Math.min(progress>=.81 ? current.current.preview.off : r.off,r.end)*travel);
 el.dataset.phase=rig.progress>=.81?"rescue":rig.progress>=.64?"end":"ride";
 el.style.setProperty("--snow",String(Math.min(1,progress*Math.max(.15,1-t/20))));
 const active=r;
 const charge=progress<.64?Math.max(1,Math.ceil(minute>=active.off?0:active.curve[minute]?.remaining??0)):Math.ceil(minute>=active.off?0:active.curve[minute]?.remaining??0);
 el.querySelector(".level")!.textContent=charge+"%";
 el.querySelector(".hour")!.textContent=clock(r.start+minute);
 el.style.setProperty("--travel",String(progress));
 el.style.setProperty("--charge",charge+"%");
 phone.rotation.set(.06*(1-travel),-.14+.26*travel,0);
 phone.position.y=-.035*Math.sin(Math.PI*travel);
 ice.uniforms.frost.value=Math.min(1,travel*Math.max(.15,1-t/20)*1.35)*(progress>=.81?1-current.current.checks.length/3:1);
 renderer.render(scene,camera);
 if(!el.dataset.rendered)el.dataset.rendered="true";
 }
 resize();refresh.current=draw;
 const observer=new ResizeObserver(resize);observer.observe(canvas);
 const lenis=new Lenis({autoRaf:true});lenis.on("scroll",ScrollTrigger.update);
 const trigger=ScrollTrigger.create({trigger:el,start:"top top",end:"bottom bottom",onUpdate:self=>{rig.progress=self.progress;if(!frame&&!stopped){last=performance.now();frame=requestAnimationFrame(tick)}}});
 return ()=>{cancelAnimationFrame(frame);canvas.removeEventListener("webglcontextlost",lost);trigger.kill();lenis.destroy();observer.disconnect();rim.geometry.dispose();rim.material.dispose();shell.geometry.dispose();shell.material.dispose();screen.geometry.dispose();ice.dispose();reflection.dispose();renderer.dispose();refresh.current=()=>{}};
 },[]);
 return <section ref={root} className="freeze" style={{backgroundColor:"hsl(205 58% "+Math.max(74,Math.min(95,86+degree*.55))+"%)"}}>
 <div className="scene">
 <div className="night">
 <h2>{outage?clock(rescued.start+rescued.off)+", 여기서 꺼졌어요":plan.home+", 집에 도착했어요"}</h2>
 <p>{outage?"귀가까지 "+Math.floor(gap/60)+"시간 "+gap%60+"분 남았어요":"귀가 시 예상 잔량 "+Math.ceil(rescued.left)+"%"}</p>
 </div>
 <div className="rescue" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const value=e.dataTransfer.getData("text/plain");if(/^[012]$/.test(value)&&!checks.includes(+value))onToggle(+value)}}>
 <h2>얼마나 더 버틸까요?</h2>
 <strong>{clock(preview.start+preview.off)} → {clock(rescued.start+rescued.off)}</strong>
 <p>예상 사용 시간 {Math.round(rescued.off)-Math.round(preview.off)}분 연장</p>
 <div>{["안주머니 보관","저전력 모드","출발 전 완충"].map((label,i)=><button type="button" draggable key={label} onDragStart={e=>e.dataTransfer.setData("text/plain",String(i))} onClick={()=>onToggle(i)} aria-pressed={checks.includes(i)}>{checks.includes(i)?"✓ ":""}{label} +{Math.round(preview.off*(1+.06*(checks.length+1)))-Math.round(rescued.off)}분</button>)}</div>
 <small>기존 체크리스트 기준으로 선택당 6% 연장 추정</small>
 <a href="#model-report">AI 추천 비교 ↓</a>
 </div>
 <div className="forecast"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M12 1v22M2.5 6.5l19 11M2.5 17.5l19-11M8 3l4 4 4-4M8 21l4-4 4 4M3 11l5-1-1-5M17 19l-1-5 5-1M3 13l5 1-1 5M17 5l-1 5 5 1"/></svg>{city}　{degree}°C</div>
 <div className="timeWall" aria-label={"꺼지는 시각 "+clock(rescued.start+rescued.off)}><span>예상 방전 시각</span><b>{clock(rescued.start+rescued.off).split(":")[0]}</b><em>:</em><b>{clock(rescued.start+rescued.off).split(":")[1]}</b></div>
 <div className="handset" onDragOver={e=>e.preventDefault()} onDrop={e=>{const key=e.dataTransfer.getData("text/plain");if(/^[012]$/.test(key)&&!checks.includes(+key))onToggle(+key)}}><canvas aria-hidden="true"/><div className="glass"><div className="island"/><span className="hour">{clock(preview.start)}</span><strong className="level">{plan.power}%</strong><div className="meter"><i/></div><span className="lockCaption">배터리 잔량</span></div></div>
 <div className="departure">{clock(preview.start)} 출발<span>{plan.name}</span></div>
 {controls}
 <div className="staticCurve">{preview.curve.filter(v=>v.i%30===0 && v.i<=preview.off).map(v=><i key={v.i} style={{height:v.remaining+"%"}}/>)}</div>
 </div></section>
}
