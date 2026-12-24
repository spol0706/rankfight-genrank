import { packs, popular, relevant, nextIndex, type Evidence } from "./game";
import { cache } from "react";
import { api, Issue, reason, previousRuns } from "./genrank-cache";
import {
  Brand,
  Category,
  eligible,
  safeText,
  Match,
  pairs,
  seeded,
  shuffle,
} from "./game";
export const today = () =>
  new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
type Run = { week_start: string; status: string };
export const edition = cache(async () => {
  let week = "";
  try {
    let warning = "";
    const { runs } = await api<{ runs: Run[] }>("runs").catch(async (e) => {
      if (!process.env.GENRANK_API_KEY?.trim() || reason(e).includes("인증"))
        throw e;
      const data = await previousRuns();
      if (!data) throw e;
      warning = "주차 갱신 지연 · 마지막 확인 기록을 표시합니다.";
      return data;
    });
    week =
      runs
        .filter((r) => r.status === "completed")
        .map((r) => r.week_start)
        .sort()
        .pop() || "";
    if (!week) throw new Issue("아직 측정이 완료된 주차가 없습니다.");
    const { categories } = await api<{ categories: Category[] }>(
      "categories?limit=1000",
      week,
    );
    const cats = eligible(categories).sort((a, b) =>
      a.key < b.key ? -1 : a.key > b.key ? 1 : 0,
    );
    if (!cats.length) throw new Issue("대결 가능한 카테고리가 없습니다.");
    return { week, cats, error: "", warning };
  } catch (e) {
    return { week, cats: [] as Category[], error: reason(e) };
  }
});
type History = {
  weeks: { week_start: string; methodology_version: string }[];
  entities: Brand[];
  points: {
    week_start: string;
    entity_id: string;
    rank: number;
    score: number;
  }[];
};
export async function ranking(cat: Category, week: string) {
  const { rankings } = await api<{ rankings: Brand[] }>(
    "categories/" +
      encodeURIComponent(cat.key) +
      "/rankings?week=" +
      week +
      "&limit=20",
    week,
  );
  return rankings.filter(
    (b) =>
      b.name &&
      popular(b.name) &&
      b.id &&
      Number.isInteger(b.rank) &&
      Number.isFinite(b.score),
  );
}
export async function roster(cat: Category, week: string) {
  const { weeks, points, entities } = await api<History>(
    "categories/" + encodeURIComponent(cat.key) + "/history?weeks=4&top=20",
    week,
  );
  if (weeks.at(-1)?.week_start !== week) return ranking(cat, week);
  const consecutive =
    weeks.length === 4 &&
    weeks.every(
      (w, i) =>
        Date.parse(week) - Date.parse(w.week_start) === (3 - i) * 604800000,
    );
  const breaks = weeks.flatMap((w, i) =>
    i > 0 &&
    w.methodology_version.split(".")[0] !==
      weeks[i - 1].methodology_version.split(".")[0]
      ? [i]
      : [],
  );
  const rows: Brand[] = [];
  for (const e of entities) {
    if (!e.name || !popular(e.name)) continue;
    const track = weeks.map((w) =>
      points.find((p) => p.week_start === w.week_start && p.entity_id === e.id),
    );
    const now = track.at(-1);
    if (
      !now ||
      !(now.rank > 0 && now.rank <= 20) ||
      !Number.isFinite(now.score)
    )
      continue;
    const ranks = track.map((p) => p?.rank ?? 0);
    rows.push({
      id: e.id,
      name: e.name,
      slug: e.slug,
      score: now.score,
      rank: now.rank,
      previous_rank: track.at(-2)?.rank ?? null,
      breaks,
      trend: consecutive && ranks.every((r) => r > 0) ? ranks : undefined,
    });
  }
  return rows.sort((a, b) => a.rank - b.rank);
}
export async function question(cat: Category, week: string) {
  try {
    const data = await api<{
      questions: { slug: string; status: string; text: string }[];
    }>(
      "categories/" + encodeURIComponent(cat.key) + "/questions?limit=20",
      week,
    );
    return (
      data.questions.find(
        (q) => q.status === "active" && q.text && safeText(q.text),
      ) ?? null
    );
  } catch {
    return null;
  }
}
export async function highlights(cats: Category[], week: string) {
  const close: Match[] = [],
    up: { brand: Brand; key: string; gain: number }[] = [];
  const lists = await Promise.all(
    packs(cats).map((p) => roster(p.cats[0], week)),
  );
  lists.forEach((brands, i) => {
    const cat = packs(cats)[i].cats[0];
    close.push(
      ...pairs(cat, brands, seeded(week)).filter(
        (m) => m.kind !== "주간 급상승",
      ),
    );
    for (const b of brands)
      if (b.trend && b.trend[0] > b.rank)
        up.push({ brand: b, key: cat.key, gain: b.trend[0] - b.rank });
  });
  return {
    lists,
    close: close.sort((a, b) => a.gap - b.gap).slice(0, 3),
    up: up
      .sort((a, b) => b.gain - a.gain)
      .filter((v, i, a) => a.findIndex((x) => x.brand.id === v.brand.id) === i)
      .slice(0, 3),
  };
}
export async function deck(
  mode: string,
  key?: string,
  match?: string,
  slug?: string,
) {
  const { cats, week, error } = await edition();
  if (error) throw new Issue(error);
  const day = today(),
    daily = mode === "daily",
    movers = mode === "movers";
  const rand = daily ? seeded(day) : Math.random;
  const themes = packs(cats);
  const pool = key
    ? cats.filter((c) => c.key === key)
    : slug
      ? (themes.find((t) => t.slug === slug)?.cats ?? [])
      : themes.map((t) => t.cats[0]);
  const lists = await Promise.all(pool.map((c) => roster(c, week)));
  const groups = pool.map((cat, i) =>
    pairs(
      cat,
      lists[i].filter((b) => popular(b.name)),
      rand,
    ).filter((m) => (m.kind === "주간 급상승") === movers),
  );
  const selected = shuffle(groups, rand).flatMap((group) => {
    const top = group.filter((m) =>
      m.pair.every((b) => b.rank <= 6 && b.trend),
    );
    const pick =
      top[0] ?? group.find((m) => m.pair.every((b) => b.rank <= 8)) ?? group[0];
    return pick ? [pick] : [];
  });
  const all = groups.flat();
  const rounds = daily
    ? [
        ...selected,
        ...all.filter(
          (m) => !selected.includes(m) && m.pair.every((b) => b.rank <= 8),
        ),
      ].slice(0, 5)
    : shuffle(all, rand)
        .sort(
          (a, b) =>
            Number(b.pair.every((v) => v.trend)) -
            Number(a.pair.every((v) => v.trend)),
        )
        .slice(0, 180);
  if (!rounds.length || (daily && rounds.length < 5))
    throw new Issue(
      movers
        ? "이번 주에는 4주 연속 기록과 상승 폭을 비교할 수 있는 대결이 없습니다."
        : "대결 가능한 데이터가 부족합니다.",
    );
  const start = mode === "endless" ? nextIndex(rounds, 0, [], true) : 0;
  if (key && match) {
    const target = all.find(
      (m) =>
        m.pair
          .map((b) => b.id)
          .sort()
          .join(",") === match,
    );
    if (target)
      rounds.splice(
        0,
        rounds.length,
        target,
        ...rounds.filter((m) => m !== target),
      );
  }
  return {
    rounds,
    day,
    start,
    title: themes.find((t) => t.slug === slug)?.title,
  };
}
type Overview = {
  questions: {
    slug: string;
    text: string;
    status: string;
    models: Evidence["models"];
  }[];
  sources: { domain: string; answers: number }[];
};
export async function detail(
  key: string,
  id: string,
  week: string,
): Promise<Evidence[]> {
  const state = await edition();
  if (state.error) throw new Issue(state.error);
  const cat = state.cats.find((c) => c.key === key);
  if (!cat || week !== state.week) throw new Issue("측정 주차가 변경됐습니다.");
  const b = (await roster(cat, week)).find((b) => b.id === id);
  if (!b) throw new Issue("이번 주 대결 정보를 확인할 수 없습니다.");
  const d = await api<Overview>(
    "entities/" + encodeURIComponent(id) + "/overview",
    week,
  );
  const cite = d.sources?.[0];
  return (d.questions ?? [])
    .filter(
      (q) =>
        q.status !== "retired" &&
        q.text &&
        relevant(b.name, q.text) &&
        q.models?.some((m) => m.mentions > 0),
    )
    .map((q) => ({
      slug: q.slug,
      question: q.text,
      source: cite ? cite.domain + " · " + cite.answers + "개 답변" : "",
      models: q.models
        .filter((m) => m.trials > 0 && Number.isFinite(m.mentions))
        .sort((a, b) => b.mentions / b.trials - a.mentions / a.trials),
    }));
}
