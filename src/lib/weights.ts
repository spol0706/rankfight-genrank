type Source = { domain: string; answers: number; type?: string };
export function sourceStats(sources: Source[], website = "") {
  const total = sources.reduce((n, s) => n + s.answers, 0);
  if (!total) return null;
  const host = website
    .replace(/^https?:\/\//i, "")
    .split("/")[0]
    .toLowerCase()
    .replace(/^www\./, "");
  const top = sources
    .slice()
    .sort((a, b) => b.answers - a.answers)
    .slice(0, 2);
  let review = 0,
    reference = 0;
  for (const s of sources) {
    const d = s.domain.toLowerCase();
    if (host && (d === host || d.endsWith("." + host))) reference += s.answers;
    else if (
      /(^|\.)(blog\.naver\.com|tistory\.com|youtube\.com|cafe\.naver\.com)$/.test(
        d,
      ) ||
      s.type === "community"
    )
      review += s.answers;
    else if (["media", "reference", "public"].includes(s.type || ""))
      reference += s.answers;
  }
  return {
    domains: top.map((s) => s.domain),
    share: top.reduce((n, s) => n + s.answers, 0) / total,
    review: review / total,
    reference: reference / total,
  };
}
export type Metric = { name: string; rates: (number | null)[] };
export type Preset = "balanced" | "review" | "reference";
export type Settings = { preset: Preset; weights: Record<string, number> };
export function decode(value: string, rows: Metric[]): Settings {
  const [mode, ...parts] = value.split(",");
  const params = new URLSearchParams(parts.join("&"));
  return {
    preset: mode === "review" || mode === "reference" ? mode : "balanced",
    weights: Object.fromEntries(
      rows.map((r) => {
        const v = params.get(r.name);
        return [r.name, v === "0" || v === "2" ? Number(v) : 1];
      }),
    ),
  };
}
export function encode(s: Settings) {
  return [
    s.preset,
    ...Object.entries(s.weights)
      .filter(([, v]) => v !== 1)
      .map(([k, v]) => encodeURIComponent(k) + "=" + v),
  ].join(",");
}
export function scores(
  rows: Metric[],
  sources: ReturnType<typeof sourceStats>[],
  { preset, weights }: Settings,
) {
  const active = rows.filter(
    (r) => r.rates.every((v) => v !== null) && weights[r.name] > 0,
  );
  const sum = active.reduce((n, r) => n + weights[r.name], 0);
  if (!sum) return null;
  if (preset !== "balanced" && sources.some((s) => !s)) return null;
  return sources.map((s, i) => {
    const mean =
      active.reduce((n, r) => n + r.rates[i]! * weights[r.name], 0) / sum;
    return Number(
      (preset === "balanced"
        ? 100 * mean
        : 80 * mean + 20 * s![preset]
      ).toFixed(1),
    );
  });
}
export function reminder(
  now: Date,
  title: string,
  details: string,
  url: string,
) {
  const stamp = (d: Date) =>
    d.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const start = new Date(now);
  start.setDate(start.getDate() + 1);
  const escape = (s: string) =>
    s.replace(/[\\;,]/g, "\\$&").replace(/\r\n?|\n/g, "\\n");
  const encoder = new TextEncoder();
  function fold(line: string) {
    let bytes = 0,
      out = "";
    for (const ch of line) {
      const n = encoder.encode(ch).length;
      if (bytes + n > 75) {
        out += "\r\n ";
        bytes = 1;
      }
      out += ch;
      bytes += n;
    }
    return out;
  }
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//RankFight//Decision//KO",
    "BEGIN:VEVENT",
    "UID:" + crypto.randomUUID() + "@rankfight",
    "DTSTAMP:" + stamp(now),
    "DTSTART:" + stamp(start),
    "DURATION:PT15M",
    "SUMMARY:" + escape(title),
    "DESCRIPTION:" + escape(details + "\n" + url),
    "URL:" + url,
    "BEGIN:VALARM",
    "TRIGGER:-PT10M",
    "ACTION:DISPLAY",
    "DESCRIPTION:" + escape(title),
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}
