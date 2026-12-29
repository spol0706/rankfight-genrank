import {ImageResponse} from 'next/og'
import {readFile} from 'node:fs/promises'
export async function GET(req:Request){
const title=new URL(req.url).searchParams.get("title")?.slice(0,70)||"AI가 잊어버린 해"
const data=await readFile("node_modules/pretendard/dist/public/static/alternative/Pretendard-ExtraBold.ttf")
return new ImageResponse(<div style={{display:"flex",flexDirection:"column",justifyContent:"space-between",width:"100%",height:"100%",background:"#F6F4EF",padding:70,fontSize:82,color:"#141414"}}><span style={{color:"#C83E2B",fontSize:36}}>GenRank.com / 기억 연표</span>{title}</div>,{width:1200,height:630,fonts:[{name:"Pretendard",data}]})}
