import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { edition } from "./data";
export async function poster(title: string, key?: string) {
  const name = key
    ? (await edition()).cats.find((c) => c.key === key)?.name_ko
    : "";
  const font = await readFile(
    process.cwd() +
      "/node_modules/pretendard/dist/public/static/alternative/Pretendard-ExtraBold.ttf",
  );
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        padding: 80,
        background: "#f8f5eb",
        color: "#151515",
        height: "100%",
        width: "100%",
        justifyContent: "space-between",
        fontSize: 52,
      }}
    >
      <span style={{ color: "#db381e" }}>RANKFIGHT / AI 추천 순위</span>
      <div style={{ display: "flex", fontSize: 90 }}>
        {name ? name + " · " : ""}
        {title}
      </div>
      <span>출처: GenRank.com</span>
    </div>,
    { fonts: [{ name: "Pretendard", data: font, weight: 800 }] },
  );
}
