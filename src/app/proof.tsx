import { original, entityUrl, questionUrl, brandLabel } from "@/lib/game";
import type { Identity } from "@/lib/research";
export function BrandLink({ b }: { b: Identity }) {
  return (
    <a className="inside" href={entityUrl(b.id)} title={b.name}>
      {brandLabel(b.name)[0]}
    </a>
  );
}
export function AskLink({ q }: { q: { text: string; slug: string } }) {
  return (
    <a className="inside" href={questionUrl(q.slug)}>
      {q.text}
    </a>
  );
}
export function Proof({
  week,
  cat,
  b,
  q,
}: {
  week: string;
  cat?: string;
  b?: Identity;
  q?: string;
}) {
  const url =
    b?.url && /^https:\/\/(www\.)?genrank\.com\//.test(b.url)
      ? b.url
      : b?.slug
        ? original("e", b.slug)
        : q
          ? original("q", q)
          : original("c", cat || "");
  return (
    <span className="proof">
      <time>{week} 측정</time>
      <a href={url} target="_blank" rel="noreferrer">
        GenRank 원문 ↗
      </a>
    </span>
  );
}
