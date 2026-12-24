import { board } from "@/lib/research";
import { packs, entityUrl, questionUrl } from "@/lib/game";
import { base } from "@/lib/meta";
import { edition } from "@/lib/data";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const { cats } = await edition();
  const profiles = (await board().catch(() => null))?.profiles ?? [];
  return [
    "/check",
    "/saved",
    "/compare",
    ...new Set([
      ...packs(cats).flatMap((t) =>
        t.cats[0].leaders.map((b) => entityUrl(b.id)),
      ),
      ...profiles.flatMap((p) => p.questions.map((q) => questionUrl(q.slug))),
    ]),
    "/",
    "/daily",
    "/endless",
    "/movers",
    "/stats",
    ...packs(cats).map((p) => "/pack/" + p.slug),
    ...cats.flatMap((c) =>
      ["/c/", "/play/"].map((p) => p + encodeURIComponent(c.key)),
    ),
  ].map((path) => ({ url: base + path }));
}
