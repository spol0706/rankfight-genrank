import "server-only";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { unstable_cache } from "next/cache";
export class Issue extends Error {}
export function reason(e: unknown) {
  return e instanceof Issue
    ? e.message
    : "GenRank.com에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.";
}
const memory = new Map<string, { until: number; data: unknown }>();
const pending = new Map<string, Promise<unknown>>();
export async function previousRuns() {
  const id = createHash("sha256").update("runs:runs").digest("hex");
  const entry =
    memory.get(id) ??
    (!process.env.VERCEL
      ? await readFile(".cache/" + id + ".json", "utf8")
          .then((s) => JSON.parse(s))
          .catch(() => null)
      : null);
  if (entry && Date.now() - entry.until <= 7 * 86400000)
    return entry.data as { runs: { week_start: string; status: string }[] };
}
const weekTTL = 86400 * 14;
export async function peek<T>(
  path: string,
  week: string,
): Promise<T | undefined> {
  const id = createHash("sha256")
    .update(week + ":" + path)
    .digest("hex");
  const hit = memory.get(id);
  if (hit && hit.until > Date.now()) return hit.data as T;
  if (!process.env.VERCEL)
    try {
      const entry = JSON.parse(
        await readFile(".cache/" + id + ".json", "utf8"),
      );
      if (entry.until > Date.now()) return entry.data;
    } catch {}
}
export async function api<T>(path: string, week = "runs"): Promise<T> {
  const key = process.env.GENRANK_API_KEY?.trim();
  if (!key)
    throw new Issue(
      "GenRank API 키가 설정되지 않았습니다. 서버에 키를 등록하면 기록이 열립니다.",
    );
  const ttl = week === "runs" ? 3600 : weekTTL;
  const id = createHash("sha256")
    .update(week + ":" + path)
    .digest("hex");
  const hit = memory.get(id);
  if (hit && hit.until > Date.now()) return hit.data as T;
  if (pending.has(id)) return pending.get(id) as Promise<T>;
  async function load() {
    const file = ".cache/" + id + ".json";
    if (!process.env.VERCEL) {
      try {
        const saved = JSON.parse(await readFile(file, "utf8"));
        if (saved.until > Date.now()) {
          memory.set(id, saved);
          return saved.data;
        }
      } catch {}
    }
    const request = async () => {
      const url = new URL("https://www.genrank.com/api/v2/" + path);
      url.searchParams.set("language", "ko");
      const res = await fetch(url, {
        headers: { Authorization: "Bearer " + key },
        cache: "no-store",
        signal: AbortSignal.timeout(8500),
      });
      if (res.status === 429)
        throw new Issue(
          "GenRank 요청 한도를 초과했습니다 (429). 한도가 갱신된 후 다시 시도해 주세요.",
        );
      if ([401, 403].includes(res.status))
        throw new Issue(
          "GenRank 인증에 실패했습니다. 서버 API 키를 확인해 주세요.",
        );
      if (!res.ok)
        throw new Issue(
          "GenRank 응답 오류 (" + res.status + "). 잠시 후 다시 시도해 주세요.",
        );
      const data = await res.json().catch(() => null);
      const field =
        path === "runs"
          ? "runs"
          : path.startsWith("categories?")
            ? "categories"
            : path.includes("/rankings")
              ? "rankings"
              : path.includes("/history")
                ? "points"
                : null;
      if (
        !data ||
        (field &&
          (!Array.isArray(data[field]) ||
            (!data[field].length && field !== "points")))
      )
        throw new Issue("이번 주에 공개된 데이터가 없습니다.");
      if (field === "rankings" && data.week_start !== week)
        throw new Issue("측정 주차가 일치하지 않습니다.");
      return data;
    };
    const data = process.env.VERCEL
      ? await unstable_cache(request, [id], { revalidate: ttl })()
      : await request();
    const entry = { until: Date.now() + ttl * 1000, data };
    if (memory.size >= 150) memory.delete(memory.keys().next().value!);
    memory.set(id, entry);
    if (!process.env.VERCEL)
      try {
        await mkdir(".cache", { recursive: true });
        await writeFile(file, JSON.stringify(entry));
      } catch {}
    return data;
  }
  const task = load().finally(() => pending.delete(id));
  pending.set(id, task);
  return task;
}

