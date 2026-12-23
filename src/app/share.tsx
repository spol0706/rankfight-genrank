"use client";
import { useEffect, useState } from "react";
import { Copy, Download, ImagePlus } from "lucide-react";
type Card = {
  day: string;
  tier: string;
  label: string;
  mark: string;
  hits: boolean[];
  report?: string[];
};
function shareUrl() {
  const site = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return (
    (site ? new URL(site).origin : window.location.origin) +
    window.location.pathname +
    (window.location.pathname === "/compare" ? window.location.search : "")
  );
}
async function drawCard({ day, tier, label, mark, hits, report }: Card) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const gloves = new Image();
  gloves.src = "/fight.svg";
  await Promise.all([
    gloves.decode().catch(() => {}),
    document.fonts.load('italic 800 80px "Barlow Condensed"'),
    document.fonts.load('900 80px "Pretendard Variable"'),
  ]);
  const ink = "#151513",
    paper = "#f8f6ee",
    red = "#d9381e",
    green = "#0f6b4f";
  function rect(x: number, y: number, w: number, h: number, color = ink) {
    ctx!.fillStyle = color;
    ctx!.fillRect(x, y, w, h);
  }
  function type(
    text: string,
    x: number,
    y: number,
    size: number,
    width: number,
    color = ink,
    style = "800",
  ) {
    ctx!.font = style + " " + size + 'px "Pretendard Variable",sans-serif';
    ctx!.fillStyle = color;
    ctx!.fillText(text, x, y, width);
  }
  rect(0, 0, 1200, 630, paper);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, 1160, 590);
  rect(56, 128, 1088, 4);
  ctx.font = 'italic 800 76px "Barlow Condensed",sans-serif';
  ctx.fillStyle = ink;
  ctx.fillText("RANK", 56, 105);
  ctx.fillStyle = red;
  ctx.fillText("FIGHT", 56 + ctx.measureText("RANK").width, 105);
  ctx.textAlign = "right";
  type(day.replaceAll("-", "."), 1144, 96, 35, 350);
  ctx.textAlign = "left";
  if (gloves.naturalWidth) ctx.drawImage(gloves, 662, 143, 460, 365);
  else type("VS", 735, 410, 220, 340, red, "italic 900");
  type(label, 60, 210, 46, 570);
  if (report) {
    report.forEach((v, i) =>
      type(v, 60, 282 + i * 62, i % 2 ? 25 : 36, 570, i % 2 ? green : ink),
    );
  } else {
    rect(58, 242, 9, 118, red);
    type(mark, 87, 357, 144, 480, ink, "900");
    rect(60, 391, 228, 54, ink);
    ctx.textAlign = "center";
    type(tier, 174, 429, 30, 202, paper);
    ctx.textAlign = "left";
    type(
      hits.filter(Boolean).length + " / " + hits.length + " 정답",
      308,
      429,
      30,
      300,
    );
    const count = Math.min(24, hits.length),
      size = Math.min(44, Math.floor(564 / count) - 4);
    hits
      .slice(-count)
      .forEach((hit, i) =>
        rect(
          60 + i * (size + Math.max(4, Math.floor(size / 4))),
          467,
          size,
          size,
          hit ? green : red,
        ),
      );
    if (count < hits.length) type("최근 24개", 60, 514, 18, 200);
  }
  rect(56, 531, 1088, 3);
  type(shareUrl(), 58, 583, 28, 742);
  ctx.textAlign = "right";
  type("출처: GenRank.com", 1142, 583, 27, 313);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("PNG unavailable"))),
      "image/png",
    ),
  );
}
function download(blob: Blob, day: string) {
  const a = document.createElement("a");
  a.download = "RankFight-" + day + ".png";
  a.href = URL.createObjectURL(blob);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export function Share(card: Card) {
  const [status, set] = useState(""),
    [fallback, manual] = useState("");
  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => set(""), 1500);
    return () => clearTimeout(timer);
  }, [status]);
  async function image(copy: boolean) {
    manual("");
    try {
      const image = drawCard(card);
      if (
        copy &&
        typeof ClipboardItem !== "undefined" &&
        navigator.clipboard?.write
      ) {
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ "image/png": image }),
          ]);
          set("이미지 복사됨!");
          return;
        } catch {
          /* Clipboard permission or PNG support unavailable. */
        }
      }
      download(await image, card.day);
      set(copy ? "PNG로 저장했습니다" : "이미지 저장됨!");
    } catch {
      set("이미지 생성 실패");
    }
  }
  async function text() {
    const value = [
      "RankFight " + card.day + " · " + card.label + " " + card.mark,
      card.report?.join("\n") ??
        card.hits.map((v) => (v ? "🟩" : "🟥")).join(""),
      shareUrl() + " #GenRank",
    ].join("\n");
    try {
      await navigator.clipboard.writeText(value);
      manual("");
      set("복사됨!");
    } catch {
      manual(value);
    }
  }
  return (
    <>
      <div className="shareActions">
        <button className="btn red" onClick={() => image(true)}>
          <ImagePlus />
          이미지 복사
        </button>
        <button className="minor" onClick={() => image(false)}>
          <Download />
          이미지 저장
        </button>
        <button className="minor" onClick={text}>
          <Copy />
          {status === "복사됨!" ? status : "텍스트 복사"}
        </button>
      </div>
      <div className="shareStatus" role="status">
        {status !== "복사됨!" && status}
      </div>
      {fallback && (
        <textarea
          aria-label="공유 텍스트"
          readOnly
          onFocus={(e) => e.target.select()}
          value={fallback}
        />
      )}
    </>
  );
}
