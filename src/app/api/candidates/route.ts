import { search, rivals } from "@/lib/research";
import { reason } from "@/lib/genrank-cache";
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  try {
    return Response.json(
      p.has("id")
        ? await rivals(p.get("id")!, p.get("key") || "")
        : await search(p.get("q") || ""),
    );
  } catch (e) {
    return Response.json(reason(e), { status: 503 });
  }
}
