import { edition, question } from "@/lib/data";
export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get("key");
  const { cats, week } = await edition();
  const cat = cats.find((c) => c.key === key);
  return Response.json(cat ? await question(cat, week) : "");
}
