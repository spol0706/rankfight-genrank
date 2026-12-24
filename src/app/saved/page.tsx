import { meta } from "@/lib/meta";
import { SavedList } from "./list";
export const metadata = meta(
  "내 결정함",
  "이 브라우저에 저장한 후보와 내 기준, 메모를 다시 확인하세요.",
  "/saved",
);
export default function Page() {
  return (
    <section className="paper">
      <small>DECISION LOG</small>
      <h1>내 결정함</h1>
      <p>
        이 브라우저에만 저장됩니다. 다시 열면 같은 기준으로 최신 측정치를
        비교합니다.
      </p>
      <SavedList />
      <a className="btn red" href="/check">
        새 후보 비교 →
      </a>
    </section>
  );
}
