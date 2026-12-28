import { edition } from "./data";
import { api, reason, peek } from "./genrank-cache";
import { cities, bases, type Kind } from "./battery-model";
import type { Brand } from "./game";
import snapshots from "../../data/weather-snapshot.json";
import {readFile,writeFile,rename} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
type Forecast={temps:number[],temp:number,live:boolean,fetchedAt:string};
const memory=new Map<string,Forecast>();
export async function weather(city: keyof typeof cities) {
  const [, lat, lon] = cities[city];
  const file=join(tmpdir(),"winter-v3-"+city+".json");
  for(let attempt=0;attempt<2;attempt++) try {
    if(process.env.WEATHER_FORCE_FAILURE==="1") throw Error();
    const r = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=" +
        lat +
        "&longitude=" +
        lon +
        "&current=temperature_2m,apparent_temperature,wind_speed_10m&hourly=temperature_2m&timezone=Asia%2FSeoul&forecast_days=2",
      { cache:"no-store", signal: AbortSignal.timeout(5000) },
    );
    if (!r.ok) throw Error();
    const d = await r.json(),
      temps: number[] = d.hourly.temperature_2m.slice(0,24);
    if (
      temps.length !== 24 ||
      !temps.every(Number.isFinite) ||
      !Number.isFinite(d.current.temperature_2m) ||
      d.current.time.slice(0, 10) !==
        new Date(Date.now() + 32400000).toISOString().slice(0, 10)
    )
      throw Error();
    const mornings=[0,24].map(offset=>d.hourly.temperature_2m.slice(offset+6,offset+10));
    const morningMin=mornings.every(hours=>hours.length===4 && hours.every(Number.isFinite)) ? mornings.map(hours=>Math.min(...hours)) : undefined;
    const result={morningMin,temps,temp:d.current.temperature_2m as number,live:true,fetchedAt:new Date().toISOString()};
    memory.set(city,result);
    const tmp=file+crypto.randomUUID();
    try { await writeFile(tmp,JSON.stringify(result)); await rename(tmp,file) } catch {}
    return result;
  } catch { continue }
  const cached=memory.get(city);
  if(cached)return {...cached,live:false};
  try {
    const saved=JSON.parse(await readFile(file,"utf8"));
    if(saved.temps.length===24 && saved.temps.every(Number.isFinite) && Number.isFinite(saved.temp) && Date.parse(saved.fetchedAt))return {...saved,live:false} as Forecast;
  } catch {}
  const {data,fetchedAt}=snapshots[city];
  return {temps:data.hourly.temperature_2m,temp:data.current.temperature_2m,live:false,fetchedAt};
}
export async function catalog(key?: string) {
  const { week, cats, error, warning } = await edition();
  const tabs = Object.keys(bases)
    .flatMap((k) => {
      const c = cats.find(
        (c) =>
          c.name_ko.includes(k) &&
          !/충전소|전기차 충전|수리|케이스/.test(c.name_ko),
      );
      return c ? [{ kind: k as Kind, key: c.key }] : [];
    })
    .filter((t, i, list) => list.findIndex((v) => v.key === t.key) === i)
    .slice(0, 6);
  const tab = tabs.find((t) => t.key === key) ?? tabs[0];
  let rows: (Brand & { counts?: string })[] = [],
    issue = error;
  if (tab)
    try {
      rows = (
        await api<{ rankings: Brand[] }>(
          "categories/" +
            encodeURIComponent(tab.key) +
            "/rankings?week=" +
            week +
            "&limit=20",
          week,
        )
      ).rankings.slice(0, 12);
      rows = await Promise.all(rows.map((b, i) => enrich(b, week, i < 6)));
    } catch (e) {
      issue = reason(e);
    }
  return { week, tabs, tab, rows, issue, warning };
}
export async function enrich(
  b: Brand,
  week: string,
  load: boolean,
): Promise<Brand & { counts?: string }> {
  const path = "entities/" + encodeURIComponent(b.id) + "/overview";
  type Overview = {
    meta: { week_start: string };
    entity: {
      id: string;
      score_summary?: { mentions_4w: number; trials_4w: number };
    };
  };
  const d =
    (await peek<Overview>(path, week)) ??
    (load ? await api<Overview>(path, week).catch(() => null) : null);
  const s = d?.entity?.score_summary;
  return d?.meta?.week_start === week &&
    d.entity.id === b.id &&
    s &&
    Number.isInteger(s.mentions_4w) &&
    Number.isInteger(s.trials_4w)
    ? { ...b, counts: s.mentions_4w + " / " + s.trials_4w }
    : b;
}
