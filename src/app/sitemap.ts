import { packs } from "@/lib/game";
import { base } from "@/lib/meta";
import { edition } from "@/lib/data";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const { cats } = await edition();
  return [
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
