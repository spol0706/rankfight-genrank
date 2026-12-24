import {weather} from '@/lib/winter'
import {cities} from '@/lib/battery-model'
export async function GET(req:Request){const c=new URL(req.url).searchParams.get("city")||"";return Response.json(await weather(Object.hasOwn(cities,c)?c as keyof typeof cities:"seoul"))}