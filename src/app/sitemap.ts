import {base} from '@/lib/meta'
import {cities} from '@/lib/battery-model'
import {catalog} from '@/lib/winter'
export default async function sitemap(){const d=await catalog();return ["/","/saved","/methodology",...Object.keys(cities).map(c=>"/city/"+c),...d.rows.map(b=>"/device/"+b.id)].map(path=>({url:base+path}))}