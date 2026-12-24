export type Brand = {
  id: string;
  slug: string;
  name: string;
  score: number;
  rank: number;
  previous_rank: number | null;
  trend?: number[];
  breaks?: number[];
};
export type Category = {
  key: string;
  name_ko: string;
  leaders: Pick<Brand, "id" | "name" | "score" | "slug">[];
};
export type Match = {
  key: string;
  name: string;
  pair: Brand[];
  kind: string;
  winner: number;
  gap: number;
};
export const source = "https://www.genrank.com/ko-kr";
export function original(type: "c" | "e" | "q", key: string) {
  return key ? source + "/" + type + "/" + encodeURIComponent(key) : source;
}
export function seeded(day: string) {
  let seed = 17;
  for (const c of day) seed = Math.imul(seed, 31) + c.charCodeAt(0);
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function shuffle<T>(arr: T[], rand = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const restricted =
  /정신건강|정신과|심리상담|병원|의원|치과|성형|응급|위기|자살|장례|법률|형사|도박|성인|의료|클리닉|변호사|법무법인|카지노|보건소|중독|자해|호스피스|산부인과|비뇨기과|암치료|장례식/;
export function safeText(value: string) {
  const text = value.normalize("NFKC").replace(/[\s\u200B-\u200D·]/g, "");
  return (
    !restricted.test(text) &&
    !/(?:^|\D)(?:119|112|109|129|1388|1366|1393)(?!\d)|(?:1577|1588)(?:[-‐‑–—]|\d{4})|\d{2,4}[-‐‑–—]\d{3,4}[-‐‑–—]\d{4}/.test(
      text,
    )
  );
}
export function allowedCategory(c: Category) {
  return (
    !!c.key &&
    !!c.name_ko &&
    safeText(c.name_ko) &&
    safeText(c.key) &&
    !/(?:^|-)(health|healthcare|medical|dental|mental|hospital|clinic|suicide|funeral|legal|law|criminal|gambling|adult|emergency)(?:-|$)/i.test(
      c.key,
    )
  );
}
export function eligible(cats: Category[]) {
  return cats
    .filter(allowedCategory)
    .map((c) => ({
      ...c,
      leaders: (c.leaders ?? []).filter((b) => b.name && popular(b.name)),
    }))
    .filter((c) => c.leaders.length >= 2);
}
export function brandLabel(name: string) {
  const parts = name.match(/^(.+?)\s*[（(]([^()（）]+)[）)]$/);
  return parts ? [parts[1], parts[2]] : [name, ""];
}
export function pairs(cat: Category, brands: Brand[], rand: () => number) {
  if (!allowedCategory(cat)) return [];
  brands = brands.filter((b) => safeText(b.name));
  const result: Match[] = [];
  for (const [i, a] of brands.entries())
    for (const b of brands.slice(i + 1)) {
      if (
        a.id === b.id ||
        a.rank === b.rank ||
        a.score === b.score ||
        a.name === b.name
      )
        continue;
      const pair = rand() < 0.5 ? [a, b] : [b, a];
      const gap = Math.abs(a.score - b.score);
      const normal = {
        key: cat.key,
        name: cat.name_ko,
        pair,
        gap,
        kind:
          gap <= Math.max(a.score, b.score) * 0.05 ? "박빙 대결" : "순위 대결",
        winner: pair[0].rank < pair[1].rank ? 0 : 1,
      };
      result.push(normal);
      if (
        a.trend &&
        b.trend &&
        !a.breaks?.includes(3) &&
        !b.breaks?.includes(3)
      ) {
        const [x, y] = pair.map((v) => v.trend![2] - v.rank);
        if (x !== y && Math.max(x, y) > 0)
          result.push({
            ...normal,
            kind: "주간 급상승",
            winner: x > y ? 0 : 1,
          });
      }
    }
  return shuffle(result, rand);
}

export const themes = [
  {
    slug: "tech",
    title: "IT · 게이밍",
    keys: [
      "products-electronics-phones",
      "products-electronics-computers",
      "products-electronics-gaming",
    ],
  },
  {
    slug: "ai",
    title: "AI · 생산성",
    keys: [
      "software-ai-assistants",
      "software-ai-coding",
      "software-os-browsers",
    ],
  },
  {
    slug: "travel",
    title: "여행 · 도시",
    keys: [
      "places-cities",
      "services-travel-airlines",
      "services-travel-booking",
      "places-accommodations",
    ],
  },
  {
    slug: "life",
    title: "생활 · 금융 앱",
    keys: [
      "software-ecommerce-shopping",
      "software-lifestyle-navigation",
      "software-finance-budgeting",
    ],
  },
  {
    slug: "food",
    title: "푸드 · 브랜드",
    keys: [
      "services-restaurant-brands",
      "products-food-coffee",
      "products-fashion",
      "products-food-softdrinks",
    ],
  },
  {
    slug: "media",
    title: "콘텐츠 · 미디어",
    keys: [
      "software-entertainment-videostreaming",
      "software-entertainment-musicstreaming",
      "software-entertainment-webtoon",
      "content-gaming-console",
    ],
  },
];
export function packs(cats: Category[]) {
  return themes
    .map((t) => ({
      ...t,
      cats: t.keys.flatMap((k) => cats.filter((c) => c.key === k)),
    }))
    .filter((p) => p.cats.length);
}
export function popular(name: string) {
  return (
    safeText(name) &&
    !/(노무|세무|회계|법무|\b(?:IAM|LMS|ERP|B2B)\b)/i.test(name)
  );
}
export const ratio = (m: Match) =>
  m.gap / Math.max(...m.pair.map((b) => b.score));
export function nextIndex(
  pool: Match[],
  streak: number,
  used: number[],
  adaptive: boolean,
) {
  const available = pool.map((_, i) => i).filter((i) => !used.includes(i));
  if (!adaptive) return available[0] ?? 0;
  const target = streak < 3 ? 0.4 : streak < 5 ? 0.1 : 0.05;
  const cost = (i: number) =>
    streak < 3
      ? Math.max(0, target - ratio(pool[i]))
      : Math.max(0, ratio(pool[i]) - target);
  return available.sort((a, b) => cost(a) - cost(b))[0] ?? 0;
}
export function relevant(name: string, text: string) {
  if (!safeText(text)) return false;
  const hardware = [
    [/RTX|GTX|Radeon|RX\s?\d/i, /그래픽|GPU|RTX|라데온|지포스/i],
    [/Ryzen|Core i\d/i, /프로세서|CPU|라이젠/i],
    [/모니터|monitor/i, /모니터|monitor/i],
  ];
  const rule = hardware.find(([product]) => product.test(name));
  return !rule || rule[1].test(text);
}
export type Evidence = {
  slug?: string;
  question: string;
  source: string;
  models: { model_id: string; mentions: number; trials: number }[];
};

export function modelName(id: string) {
  const model = id.split("/").pop() || id;
  if (id.includes("naver-ai-overview")) return "네이버 AI 브리핑";
  if (id.includes("naver-ai-mode")) return "네이버 AI탭";
  if (id.includes("google-ai-overview")) return "구글 AI 개요";
  if (id.includes("google-ai-mode")) return "구글 AI 모드";
  if (id.includes("bing-copilot")) return "Bing Copilot";
  if (/naver|clova|hc[x]/i.test(id)) return "네이버 AI";
  if (/claude|anthropic/i.test(id)) return "Claude";
  if (/gpt|openai/i.test(id)) return "GPT";
  if (/gemini/i.test(model)) return "Gemini";
  if (/deepseek/i.test(model)) return "DeepSeek";
  const prefix = model.split(/[-_.:\s]/)[0];
  return prefix.charAt(0).toUpperCase() + prefix.slice(1);
}
export function delta(b: Brand) {
  return (b.previous_rank ?? b.rank) - b.rank;
}
export function changeLabel(change: number) {
  return change === 0
    ? "유지"
    : (change > 0 ? "▲" : "▼") + Math.abs(change) + "계단";
}
export function selectEvidence(lists: Evidence[][]) {
  const same = lists[0].find((a) =>
    lists[1].some((b) => b.question === a.question),
  );
  return same
    ? [same, lists[1].find((b) => b.question === same.question)]
    : lists.map((list) => list[0]);
}
export function compareUrl(a: string, b: string, c: string) {
  return "/compare?" + new URLSearchParams({ a, b, c }).toString();
}
export function entityUrl(id: string) {
  return "/e/" + encodeURIComponent(id);
}
export function questionUrl(slug: string) {
  return "/q/" + encodeURIComponent(slug);
}
export function concentration<T extends { answers: number }>(sources: T[]) {
  const total = sources.reduce((n, s) => n + Math.max(0, s.answers || 0), 0);
  return total
    ? sources
        .slice()
        .sort((a, b) => b.answers - a.answers)
        .map((s) => ({ ...s, share: (s.answers * 100) / total }))
    : [];
}

export function blind(a: string, b: string, c = "") {
  return "/check?" + new URLSearchParams({ a, b, c });
}
export function families(models: Evidence["models"]) {
  const groups = new Map<
    string,
    { name: string; hits: number; total: number }
  >();
  for (const m of models ?? []) {
    if (!(m.trials > 0) || !Number.isFinite(m.mentions)) continue;
    const name = modelName(m.model_id),
      v = groups.get(name) ?? { name, hits: 0, total: 0 };
    v.hits += m.mentions;
    v.total += m.trials;
    groups.set(name, v);
  }
  return [...groups.values()]
    .map((v) => ({ ...v, rate: v.hits / v.total }))
    .sort((a, b) => b.rate - a.rate);
}

export function searchOrder(query: string, name: string, leader: boolean) {
  const clean = (s: string) =>
    s.normalize("NFKC").toLowerCase().replace(/\s/g, "");
  const n = clean(name);
  if (n === clean(query)) return 0;
  const product =
    /\d+\s*(ea|kg|g|ml|개|팩|매|입)|세트|\d{4,}/i.test(name) || n.length > 10;
  return (
    (product ? 10000 : 0) +
    Math.ceil(n.length / 3) * 100 +
    (leader ? 0 : 50) +
    n.length
  );
}
export type Choice = {
  id: string;
  name: string;
  category: string;
  key: string;
};
export function distinctFindings<T extends { id: string; key: string }>(
  groups: T[][],
) {
  let best: T[] = [];
  let quality = -1;
  function visit(i: number, chosen: T[]) {
    if (i === groups.length) {
      const score = chosen.length * 10 + new Set(chosen.map((v) => v.key)).size;
      if (score > quality) {
        best = chosen;
        quality = score;
      }
      return;
    }
    const seen = new Set<string>();
    for (const item of groups[i]) {
      if (chosen.some((v) => v.id === item.id) || seen.has(item.id)) continue;
      seen.add(item.id);
      visit(i + 1, [...chosen, item]);
      if (quality === groups.length * 11) return;
    }
    visit(i + 1, chosen);
  }
  visit(0, []);
  return best;
}
