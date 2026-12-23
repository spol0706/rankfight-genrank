import { deck, edition } from "@/lib/data";
import { reason } from "@/lib/genrank-cache";
import { Problem } from "./problem";
import Arena from "./arena";
export default async function Stage({
  mode,
  category,
  match,
  slug,
}: {
  mode: string;
  category?: string;
  match?: string;
  slug?: string;
}) {
  const { week } = await edition();
  try {
    const data = await deck(mode, category, match, slug);
    return (
      <Arena
        {...data}
        mode={mode}

        week={week}
      />
    );
  } catch (e) {
    return (
      <section className="arena">
        <h1>
          {mode === "daily"
            ? "오늘의 5문제"
            : category
              ? "카테고리 대결"
              : mode === "movers"
                ? "주간 급상승"
                : slug
                  ? "테마 대결"
                  : "무한 연승"}
        </h1>
        <Problem error={reason(e)} />
        <a href="/">홈으로 돌아가기</a>
      </section>
    );
  }
}
