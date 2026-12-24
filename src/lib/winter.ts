import { edition } from "./data";
import { api, reason, peek } from "./genrank-cache";
import { cities, bases, type Kind } from "./battery-model";
import type { Brand } from "./game";
export async function weather(city: keyof typeof cities) {
  const [, lat, lon] = cities[city];
  try {
    const r = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=" +
        lat +
        "&longitude=" +
        lon +
        "&current=temperature_2m,apparent_temperature,wind_speed_10m&hourly=temperature_2m&timezone=Asia%2FSeoul&forecast_days=1",
      { next: { revalidate: 900 }, signal: AbortSignal.timeout(4500) },
    );
    if (!r.ok) throw Error();
    const d = await r.json(),
      temps: number[] = d.hourly.temperature_2m;
    if (
      temps.length !== 24 ||
      !temps.every(Number.isFinite) ||
      !Number.isFinite(d.current.temperature_2m) ||
      d.current.time.slice(0, 10) !==
        new Date(Date.now() + 32400000).toISOString().slice(0, 10)
    )
      throw Error();
    return { temps, temp: d.current.temperature_2m, live: true };
  } catch {
    return { temps: Array<number>(24).fill(-2), temp: -2, live: false };
  }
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
