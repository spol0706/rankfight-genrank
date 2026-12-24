import {
  decode,
  encode,
  reminder,
  scores,
  sourceStats,
} from "../src/lib/weights.ts";
import test from "node:test";
import assert from "node:assert/strict";
import {
  eligible,
  brandLabel,
  pairs,
  seeded,
  shuffle,
  original,
  source,
} from "../src/lib/game.ts";

const cat = { key: "test", name_ko: "테스트" };
const brand = (id, rank, score, trend) => ({
  id,
  name: id,
  rank,
  score,
  trend,
});
const a = brand("A", 1, 100, [1, 2, 1, 1]);
const b = brand("B", 2, 95, [6, 5, 4, 2]);
test("같은 KST 날짜의 문제 순서와 좌우 배치 재현", () => {
  function daily(day) {
    const rand = seeded(day);
    return shuffle(
      Array.from({ length: 12 }, (_, i) => brand(String(i), i + 1, 100 - i)),
      rand,
    )
      .flatMap((c) => pairs(cat, [a, c], rand))
      .slice(0, 5);
  }
  assert.deepEqual(daily("2026-12-20"), daily("2026-12-20"));
  assert.notDeepEqual(daily("2026-12-20"), daily("2026-12-21"));
});
test("박빙 5% 포함, 동점 제외, 순위와 급상승 승자 구분", () => {
  for (const roll of [0.1, 0.9]) {
    const matches = pairs(cat, [a, b], () => roll);
    assert.equal(matches.length, 2);
    for (const m of matches)
      assert.equal(m.pair[m.winner].id, m.kind === "박빙 대결" ? "A" : "B");
  }
  assert.equal(
    pairs(cat, [a, brand("C", 2, 94.99)], Math.random)[0].kind,
    "순위 대결",
  );
  assert.deepEqual(pairs(cat, [a, brand("C", 2, 100)], Math.random), []);
});
test("원문 주소와 슬러그 누락 시 대체 주소", () => {
  assert.equal(original("e", ""), source);
  assert.equal(original("c", "a/b"), source + "/c/a%2Fb");
});

test("민감 카테고리, 긴급번호, 지역 의원은 홈과 대결에서 제외", () => {
  const leaders = [a, b, brand("119", 3, 20)];
  assert.deepEqual(eligible([{ ...cat, leaders }])[0].leaders, [a, b]);
  for (const name_ko of [
    "정신 건강의학과 및 심리상담",
    "응급실",
    "법률 자문",
    "성인",
    "장례",
    "치과",
    "도박",
  ]) {
    const item = { ...cat, name_ko, leaders };
    assert.deepEqual(eligible([item]), []);
    assert.deepEqual(pairs(item, [a, b], Math.random), []);
  }
  for (const label of [
    "119",
    "112",
    "109",
    "위기상담 1577-0199",
    "상담 1588-1111",
    "서울의원 (선릉)",
    "가병원 (역삼)",
  ]) {
    assert.deepEqual(pairs(cat, [a, brand(label, 2, 95)], Math.random), []);
  }
  assert.deepEqual(brandLabel("테스트 (코리빙 브랜드)"), [
    "테스트",
    "코리빙 브랜드",
  ]);
});
test("한 자리로 반올림한 값이 같아도 원본 점수로 대결", () => {
  const [pair] = pairs(cat, [a, brand("C", 2, 99.99)], Math.random);
  assert.equal(pair.pair[pair.winner].id, "A");
  assert.ok(pair.gap > 0);
});

import { nextIndex, relevant, packs, popular } from "../src/lib/game.ts";
test("RTX에는 모니터 질문을 붙이지 않는다", () => {
  assert.equal(relevant("RTX 5060", "게이밍 모니터 추천해 줘"), false);
  assert.equal(relevant("RTX 5060", "가성비 그래픽카드는?"), true);
  assert.equal(
    relevant("AMD Radeon RX 9060 XT 16GB", "게이밍 모니터 추천해 줘"),
    false,
  );
});
test("연승 단계별 격차와 이미 사용한 문제 제외", () => {
  const pool = [8, 4, 46].map((gap) => ({ pair: [a, b], gap }));
  assert.equal(nextIndex(pool, 0, [], true), 2);
  assert.equal(nextIndex(pool, 3, [], true), 0);
  assert.equal(nextIndex(pool, 5, [], true), 1);
  assert.equal(nextIndex(pool, 5, [1], true), 0);
});
test("전문 분야는 테마에 포함하지 않는다", () => {
  assert.deepEqual(packs([{ ...cat, key: "software-security-identity" }]), []);
  for (const name of ["노무법인 이안", "IAM", "119", "LMS"])
    assert.equal(popular(name), false);
});

test("4주 중 초기 방식 변경은 전주 비교 가능, 최근 구간 변경은 급상승에서 제외", () => {
  const movers = (breaks) =>
    pairs(cat, [{ ...a, breaks }, b], Math.random).filter(
      (q) => q.kind === "주간 급상승",
    );
  assert.equal(movers([1]).length, 1);
  assert.equal(movers([3]).length, 0);
});

import {
  modelName,
  selectEvidence,
  delta,
  changeLabel,
} from "../src/lib/game.ts";
test("급상승은 점수와 독립적으로 전주와 이번 주의 차이를 표시", () => {
  const up = { previous_rank: 16, rank: 12, score: 67.9 };
  const down = { previous_rank: 6, rank: 7, score: 96.1 };
  assert.equal(changeLabel(delta(up)), "▲4계단");
  assert.equal(changeLabel(delta(down)), "▼1계단");
  assert.equal(changeLabel(0), "유지");
});
test("모델 표시 이름과 미등록 모델 접두사", () => {
  assert.deepEqual(
    [
      "anthropic/claude-haiku-5.5",
      "gpt-6-luna",
      "gemini-3.5-flash-lite",
      "naver/hcx-7",
      "vendor/orion-3-pro",
    ].map(modelName),
    ["Claude", "GPT", "Gemini", "네이버 AI", "Orion"],
  );
});
test("양측 공통 질문을 우선하며 없는 응답은 만들지 않는다", () => {
  const x = { question: "x" },
    y = { question: "y" };
  assert.deepEqual(selectEvidence([[x, y], [y]]), [y, y]);
  assert.deepEqual(selectEvidence([[], [y]]), [undefined, y]);
});

import { families, concentration, compareUrl } from "../src/lib/game.ts";
test("모델 계열의 시행 수를 합산하고 0회 시행을 제외", () => {
  const rows = families([
    { model_id: "gpt-6", mentions: 1, trials: 2 },
    { model_id: "openai/gpt-5", mentions: 1, trials: 6 },
    { model_id: "claude", mentions: 0, trials: 0 },
  ]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].rate, 0.25);
});
test("인용 도메인 편중도와 빈 데이터 처리", () => {
  assert.equal(
    concentration([
      { domain: "a", answers: 1 },
      { domain: "b", answers: 3 },
    ])[0].share,
    75,
  );
  assert.deepEqual(concentration([{ answers: 0 }]), []);
});
test("비교 링크는 검색 후보와 분야를 보존", () => {
  const url = new URL(compareUrl("a", "b", "a&b"), "https://example.org");
  assert.equal(url.searchParams.get("c"), "a&b");
});

import { searchOrder, distinctFindings } from "../src/lib/game.ts";
test("정확한 상호를 우선하고 단위가 붙은 상품은 뒤로 정렬", () => {
  const names = [
    "쿠팡 500g 세트",
    "쿠팡 글로벌",
    "쿠팡",
    "쿠팡 낚시대 59000EA",
  ];
  names.sort(
    (a, b) => searchOrder("쿠팡", a, false) - searchOrder("쿠팡", b, false),
  );
  assert.deepEqual(names.slice(0, 2), ["쿠팡", "쿠팡 글로벌"]);
});
test("세 발견에서 브랜드 중복을 피하고 분야 다양성을 우선", () => {
  const a = { id: "a", key: "food" },
    b = { id: "b", key: "food" },
    c = { id: "c", key: "life" },
    d = { id: "d", key: "tech" };
  assert.deepEqual(distinctFindings([[a], [a, b, c], [d]]), [a, c, d]);
  assert.deepEqual(distinctFindings([[a], [a], [a]]), [a]);
});

test("내 기준 역전, 링크 복원과 누락 처리", () => {
  const rows = [
    { name: "네이버 AI탭", rates: [1, 0] },
    { name: "GPT", rates: [0, 0.5] },
    { name: "X", rates: [1, null] },
  ];
  const s = decode("", rows);
  assert.deepEqual(scores(rows, [null, null], s), [50, 25]);
  s.weights.GPT = 2;
  s.weights["네이버 AI탭"] = 0;
  assert.deepEqual(decode(encode(s), rows), s);
  assert.deepEqual(scores(rows, [null, null], s), [0, 50]);
  s.preset = "review";
  assert.equal(scores(rows, [null, null], s), null);
  const source = sourceStats(
    [
      { domain: "blog.naver.com", answers: 5 },
      { domain: "x.kr", answers: 3 },
      { domain: "b.kr", answers: 2 },
    ],
    "https://x.kr",
  );
  assert.equal(source.share, 0.8);
  assert.equal(source.reference, 0.3);
  assert.deepEqual(scores(rows, [source, source], s), [10, 50]);
  s.weights.GPT = 0;
  assert.equal(scores(rows, [source, source], s), null);
});
test("일정의 한글 줄 접기와 특수문자 이스케이프", () => {
  const file = reminder(
    new Date("2026-12-31T13:00:00Z"),
    "비교".repeat(50),
    "a,b;",
    "https://site.test/",
  );
  assert.ok(file.split("\r\n").every((line) => Buffer.byteLength(line) <= 75));
  assert.ok(file.includes("DTSTART:20270101T130000Z"));
  assert.ok(file.includes("a\\,b\\;"));
});
