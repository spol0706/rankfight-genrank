import { detail } from "@/lib/data";
import { reason } from "@/lib/genrank-cache";
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  try {
    return Response.json(
      await detail(q.get("key") || "", q.get("id") || "", q.get("week") || ""),
    );
  } catch (e) {
    return Response.json(reason(e), { status: 503 });
  }
}
