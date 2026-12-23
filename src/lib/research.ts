import "server-only";
import { cache } from "react";
import { api, Issue, reason } from "./genrank-cache";
import { edition, highlights, today } from "./data";
import {
  Brand,
  Category,
  Evidence,
  packs,
  safeText,
  popular,
  allowedCategory,
  families,
  concentration,
  seeded,
  shuffle,
} from "./game";
export type Identity = Pick<Brand, "id" | "slug" | "name"> & {
  website?: string;
  url?: string;
};
export type Ask = {
  slug: string;
  text: string;
  models: Evidence["models"];
  status: string;
};
export type Rank = Category & { rank: number; score: number; level: number };
export type Profile = {
  entity: Identity;
  categories: Rank[];
  questions: Ask[];
  sources: { domain: string; answers: number }[];
  co_mentions: Identity[];
  trend: {
    category: Category;
    points: { week_start: string; rank: number; methodology_version: string }[];
  }[];
  runs: { status: string; week_start: string; scope: string }[];
};
type Answer = {
  question: { slug: string; text: string; categories: string[] };
  week_start: string;
  responses: {
    model_id: string;
    week_start: string;
    status: string;
    entities: (Identity & { rank: number })[];
    citations: { domain: string; url: string }[];
  }[];
};
const enc = encodeURIComponent;
async function current() {
  const { week, error } = await edition();
  if (error && !week) throw new Issue(error);
  return week;
}
function segment(id: string) {
  if (
    !id ||
    typeof id !== "string" ||
    id.length > 200 ||
    /[\/\\?#\s]/.test(id) ||
    /^\.+$/.test(id)
  )
    throw new Issue("유효한 항목을 선택해 주세요.");
  return enc(id);
}
export const profile = cache(async (id: string) => {
  const week = await current();
  const d = await api<Profile>("entities/" + segment(id) + "/overview", week);
  if (!d.entity?.name || !popular(d.entity.name))
    throw new Issue("비교할 수 없는 후보입니다.");
  const last = d.runs?.find(
    (r) => r.scope === "national" && r.status === "completed",
  );
  if (last && last.week_start !== week)
    throw new Issue("주간 측정이 갱신 중입니다. 잠시 후 다시 시도해 주세요.");
  return {
    ...d,
    questions: (d.questions ?? []).filter(
      (q) => q.slug && q.text && q.status !== "retired" && safeText(q.text),
    ),
    categories: (d.categories ?? []).filter(
      (c) => allowedCategory(c) && c.rank > 0 && Number.isFinite(c.score),
    ),
    co_mentions: (d.co_mentions ?? []).filter((b) => b.name && popular(b.name)),
    sources: (d.sources ?? []).filter((s) => s.domain && s.answers > 0),
    trend: d.trend ?? [],
  };
});
export const answer = cache(async (slug: string) => {
  const week = await current();
  const d = await api<Answer>("questions/" + segment(slug) + "/results", week);
  if (!d.question?.text || !safeText(d.question.text))
    throw new Issue("공개된 질문을 찾을 수 없습니다.");
  if (d.week_start !== week) throw new Issue("이번 주 질문 결과가 없습니다.");
  return {
    ...d,
    responses: d.responses
      .filter((r) => r.status === "ok" && r.week_start === week)
      .map((r) => ({
        ...r,
        entities: r.entities.filter((b) => b.name && popular(b.name)),
      })),
  };
});
export async function search(q: string) {
  if (
    typeof q !== "string" ||
    q.trim().length < 2 ||
    q.length > 100 ||
    !safeText(q)
  )
    throw new Issue(
      "검색어를 각각 2~100자로 입력해 주세요. 민감한 주제는 제외됩니다.",
    );
  const d = await api<{ entities: Identity[] }>(
    "entities/search?q=" + enc(q.trim()) + "&limit=10",
    await current(),
  );
  return d.entities
    .filter((b) => b.name && popular(b.name))
    .sort((a, b) => a.name.localeCompare(b.name, "ko"));
}
export const report = cache(async (a: string, b: string, c: string) => {
  if (a === b) throw new Issue("서로 다른 후보를 선택해 주세요.");
  const profiles = await Promise.all([profile(a), profile(b)]);
  const shared = profiles[0].categories
    .filter((x) => profiles[1].categories.some((y) => y.key === x.key))
    .sort((x, y) => y.level - x.level);
  const cat = shared.find((x) => x.key === c) ?? shared[0];
  if (!cat)
    throw new Issue(
      "두 후보가 함께 측정된 분야가 없습니다. 같은 분야의 후보를 골라 주세요.",
    );
  const ranks = profiles.map((p) =>
    p.categories.find((v) => v.key === cat.key)!,
  );
  const questions = [
    ...new Map(
      profiles.flatMap((p) => p.questions).map((q) => [q.slug, q]),
    ).values(),
  ].sort(
    (a, b) =>
      Number(
        profiles.every((p) => p.questions.some((q) => q.slug === b.slug)),
      ) -
      Number(profiles.every((p) => p.questions.some((q) => q.slug === a.slug))),
  );
  return { profiles, ranks, cat, questions };
});
export const board = cache(async () => {
  const { cats, week, error } = await edition();
  if (error) throw new Issue(error);
  const themes = packs(cats);
  const featured = shuffle(themes, seeded(today()))[0]?.cats[0];
  if (!featured) throw new Issue("대결 후보가 부족합니다.");
  const [x, y] = featured.leaders;
  const profiles = (
    await Promise.all([x, y].map((b) => profile(b.id).catch(() => null)))
  ).filter((p) => p !== null);
  const spread = profiles
    .flatMap((p) =>
      p.questions.map((q) => {
        const rows = families(q.models),
          first = rows[0],
          last = rows.at(-1);
        return { p, q, first, last, gap: last ? first.rate - last.rate : 0 };
      }),
    )
    .filter((v) => v.gap > 0)
    .sort((a, b) => b.gap - a.gap)[0];
  const skew = profiles
    .map((p) => ({ p, top: concentration(p.sources)[0] }))
    .filter((v) => v.top)
    .sort((a, b) => b.top.share - a.top.share)[0];
  const weekly = await highlights(cats, week).catch((e) => reason(e));
  const rise =
    typeof weekly === "string"
      ? undefined
      : weekly.lists
          .flatMap((list, i) => {
            const middle = Math.floor(list.length / 2),
              median =
                list.length % 2
                  ? list[middle].score
                  : (list[middle - 1]?.score + list[middle]?.score) / 2;
            return list
              .filter((b) => b.score < median && b.trend && b.trend[0] > b.rank)
              .map((b) => ({
                b,
                gain: b.trend![0] - b.rank,
                key: themes[i].cats[0].key,
                other: list[0],
                median,
              }));
          })
          .sort((a, b) => b.gain - a.gain)[0];
  return { featured, week, x, y, profiles, spread, skew, weekly, rise };
});
