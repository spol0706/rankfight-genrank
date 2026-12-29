import {fields,decades} from "@/data/era-map"
import {base} from "@/lib/meta"
import {list,weeks} from "@/lib/archive"
export const dynamic="force-dynamic"
export default async function sitemap(){
const paths=["/","/saved",...decades.map(y=>"/era/"+y+"s"),...Array.from({length:53},(_,i)=>"/year/"+(1960+i))]
try{const week=(await weeks()).dates[0];for(const k of Object.keys(fields)){const rows=await list(k,week).catch(()=>[]);for(const r of rows)paths.push("/entity/"+r.id)}}catch{}
return [...new Set(paths)].map(path=>({url:base+path}))}
