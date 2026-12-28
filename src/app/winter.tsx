"use client";
import { Snowflake, Check, MapPin, Smartphone, BatteryMedium } from "lucide-react";
import {Freeze} from "./freeze";
import { useState, useEffect } from "react";
import {
  simulate,
  bases,
  cities,
  clock,
  type Plan,
  type Kind,
} from "@/lib/battery-model";
import type { catalog, weather } from "@/lib/winter";
import { original } from "@/lib/game";
type Weather = Awaited<ReturnType<typeof weather>>;
type Entry = { p: Plan; off: number; date: number };
function read(): Entry[] {
  return JSON.parse(localStorage.getItem("winter1") || "[]");
}
function download(url: string, name: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function alarm(date: number, minutes: number) {
  if (minutes <= 45) return alert("이미 알림 시각을 지났습니다.");
  const stamp = (t: number) =>
    new Date(t).toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  download(
    URL.createObjectURL(
      new Blob(
        [
          [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//Winter//KO",
            "BEGIN:VEVENT",
            "UID:" + crypto.randomUUID() + "@winter",
            "DTSTAMP:" + stamp(Date.now()),
            "DTSTART:" + stamp(date + (minutes - 45) * 60000),
            "DURATION:PT5M",
            "SUMMARY:예상 방전 45분 전 충전 확인",
            "BEGIN:VALARM",
            "ACTION:DISPLAY",
            "TRIGGER:PT0S",
            "DESCRIPTION:배터리 확인",
            "END:VALARM",
            "END:VEVENT",
            "END:VCALENDAR",
            "",
          ].join("\r\n"),
        ],
        { type: "text/calendar" },
      ),
    ),
    "battery.ics",
  );
}
export function Clock({
  city,
  report,
  weather: w,
  initialTime,
  data,
  id,
}: {
  city: Plan["city"];
  report?: React.ReactNode;
  weather: Weather;
  initialTime: number;
  data: Awaited<ReturnType<typeof catalog>>;
  id?: string;
}) {
  const { tabs, rows, tab, week } = data,
    kind = tab?.kind || "스마트폰",
    item = rows.find((v) => v.id === id) || rows[0];
  const [p, set] = useState<Plan>({
      city,
      kind,
      name: item?.name || kind,
      power: 70,
      health: 90,
      usage: 1.25,
      outside: 80,
      hours: bases[kind],
      home: clock(
        (Math.round((initialTime / 60000 + 540 + 360) / 30) * 30) % 1440,
      ),
      manual: null,
    }),
    [now, time] = useState(initialTime),
    [msg, say] = useState("");
  useEffect(() => {
    try {
      const last = read()[0];
      const stored = JSON.parse(localStorage.getItem("commute") || "null");
      if (stored && !location.search && location.pathname === "/") {
        if (
          stored.city !== city ||
          stored.c !== tab?.key ||
          stored.id !== item?.id
        ) {
          location.replace(
            "/?" +
              new URLSearchParams({
                city: stored.city,
                c: stored.c || "",
                id: stored.id || "",
                restore: "1",
              }),
          );
          return;
        }
      }
      if (
        stored &&
        (!location.search ||
          location.search.includes("restore=") ||
          location.search.includes("city="))
      ) {
        set((v) => ({ ...v, ...stored.pattern }));
        say("내 출근길 설정 불러옴");
      } else if (location.pathname === "/" && !location.search && last) {
        if (last.p.city !== city) {
          location.replace("/?city=" + last.p.city + "&resume=1");
          return;
        }
        set({ ...last.p, manual: null });
      }
      if (location.search.includes("resume=")) {
        const r =
          read()[Number(new URLSearchParams(location.search).get("resume"))];
        if (r) set({ ...r.p, manual: null });
      }
    } catch {}
    time(Date.now());
    const timer = setInterval(() => time(Date.now()), 60000);
    return () => clearInterval(timer);
  }, [city, w.live]);
  function change(v: Partial<Plan>) {
    set({ ...p, ...v });
    say("");
  }
  useEffect(() => {
    if (!now || location.pathname !== "/") return;
    const { health, usage, outside, home, power } = p;
    try {
      const timer = setTimeout(() => {
        try {
          localStorage.setItem(
            "commute",
            JSON.stringify({
              city,
              c: tab?.key,
              id: item?.id,
              pattern: { health, usage, outside, home, power },
            }),
          );
          setSaved(true);
        } catch {}
      }, 120);
      return () => clearTimeout(timer);
    } catch {}
  }, [p, city, item?.id, tab?.key, now]);
  const [saved,setSaved]=useState(false);
  const [checks, toggle] = useState<number[]>([]);
  const r = simulate(
      { ...p, usage: p.usage / (1 + checks.length * 0.06) },
      w.temps,
      now,
    ),
    cityName = cities[city][0],
    temp = p.manual ?? w.temp,
    unit = p.kind === "전기차" ? "km" : p.kind === "보조배터리" ? "회" : "시간";
  const ready = w.temps.length === 24 || p.manual !== null;
  const mornings = "morningMin" in w && Array.isArray(w.morningMin) && w.live ? w.morningMin.map((degree:number)=>({
    degree, minutes:simulate({...p,manual:degree},w.temps,now).off
  })) : [];
  const headline = clock(r.start + r.off) + " 꺼짐 예상";
  async function image(copy: boolean) {
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = 1350;
    const g = c.getContext("2d")!;
    g.fillStyle = "#092e40";
    g.fillRect(0, 0, 1080, 1350);
    [
      "배터리 1%의 배신",
      cityName + " " + temp + "°C · " + (p.manual === null ? "오늘" : "수동"),
      p.name,
      headline,
      "상온 대비 " + r.loss + "분 단축",
      p.home + " 귀가 · " + Math.round(r.left) + "%",
      "GenRank.com " + week + " 측정 · 일반 추정치",
    ].forEach((s, i) => {
      g.fillStyle = i === 3 ? "#afffd6" : "white";
      g.font = "bold " + (i === 3 ? 116 : i === 6 ? 42 : 62) + "px sans-serif";
      g.fillText(s, 65, 150 + i * 175, 950);
    });
    c.toBlob(async (b) => {
      if (!b) return;
      if (copy)
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ "image/png": b }),
          ]);
          say("복사 완료");
          return;
        } catch {}
      download(URL.createObjectURL(b), "winter.png");
    });
  }
  return (
    <>
      <Freeze checks={checks} onToggle={i=>toggle(checks.includes(i)?checks.filter(n=>n!==i):[...checks,i])} plan={p} temps={w.temps} degree={temp} city={cityName} controls={<div className="quickInputs">
        <label>
          <MapPin size={15}/> 도시
          <select
            value={city}
            onChange={(e) =>
              (location.href =
                "/?city=" +
                e.target.value +
                "&c=" +
                (tab?.key || "") +
                "&id=" +
                (item?.id || ""))
            }
          >
            {Object.entries(cities).map(([k, [name]]) => (
              <option key={k} value={k}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <Smartphone size={15}/> 기기
          <select
            aria-label="추천 후보"
            value={p.name}
            onChange={(e) => {
              const v = rows.find((v) => v.name === e.target.value);
              location.href =
                "/?city=" +
                city +
                "&c=" +
                (tab?.key || "") +
                "&id=" +
                (v?.id || "");
            }}
          >
            {!rows.some((b) => b.name === p.name) && <option>{p.name}</option>}
            {rows.map((b) => (
              <option key={b.id}>{b.name}</option>
            ))}
          </select>
        </label>
        <label>
          <BatteryMedium size={16}/> 잔량 <b>{p.power}%</b>
          <input
            type="range"
            min="10"
            max="100"
            value={p.power}
            onChange={(e) => change({ power: +e.target.value })}
          />
        </label>
      </div>}/>
      <div id="model-report">{report}</div><p id="conditions">영하 출근·등교 10분 전, 보조배터리 챙길까?</p>
      {!w.live && <aside>직전 실제 예보 사용 ({new Date(Date.parse(w.fetchedAt)+32400000).toISOString().slice(5,16).replace("-","/").replace("T"," ")} 기준) · <a href={"?city="+city}>재시도</a></aside>}
      <div className="dashboard">
        <div>
          <section className="dial" data-state={r.left <= 0 ? "low" : r.left < 30 ? "warn" : "ok"}>
            <div className="reading">
              <div className="weather"><MapPin size={16}/>{cityName} {ready && <strong>{temp}°C</strong>}<span>{p.manual !== null ? "수동 설정" : w.live ? "실시간 예보" : "저장 예보"}</span></div>
              {ready && now ? <>
                <h1>{r.left >= 30 ? "귀가까지 충분" : "보조배터리 챙기세요"}</h1>
                <div className="digits">{clock(r.start+r.off)}<span>꺼짐 예상</span></div>
                <div className="marginTime">{p.home} 귀가 시 {r.left > 0 ? Math.ceil(r.left)+"% 남음" : Math.ceil(r.end-r.off)+"분 부족"}</div>
                <p>20°C 상온 {clock(r.start+r.normal)} · {r.loss}분 단축 ({r.percent.toFixed(1)}%)</p>
              </> : <h1>{ready ? "방전 시각 계산 중" : "기온을 불러오지 못했습니다"}</h1>}
              <WinterNight/>
            </div>
            {ready && now && <div className="plot"><Chart r={r}/></div>}
          </section>
          {item && <div className="verdictLine"><strong>{item.name} · AI 추천 {item.rank}위 {item.counts && "· 4주 언급 "+item.counts+"회"} · {clock(r.start+r.off)} 꺼짐 예상</strong><small>{week} 측정 · <a href={original("e",item.slug)} target="_blank" rel="noopener noreferrer">GenRank 원문 ↗</a></small></div>}

          <div className="cold">
            {[-5, -10].map((t) => (
              <button key={t} aria-pressed={p.manual===t} onClick={() => change({ manual: t })}>
                <Snowflake size={17}/> {t === -5 ? "영하" : "한파"} {t}°C 시뮬레이션
              </button>
            ))}
          </div>
          <button onClick={() => alarm(now, r.off)}>
        꺼지기 45분 전 알람 (.ics)
      </button>
          <h2>외출 준비 체크리스트</h2>
          <div className="prep">
            {["안주머니 보관", "저전력 모드", "출발 전 완충"].map((s, i) => (
              <button
                key={s}
                aria-pressed={checks.includes(i)}
                onClick={() =>
                  toggle(
                    checks.includes(i)
                      ? checks.filter((n) => n !== i)
                      : [...checks, i],
                  )
                }
              >
                <Check size={16}/>{s}
              </button>
            ))}
          </div>
          <small>
            보수적 추정 · 선택당 사용 시간 6% 연장 · 저장 시 기본 조건 적용
          </small>
          <section className="shareActions"><h2>알림과 공유</h2>
      
      <button
        onClick={() => {
          try {
            localStorage.setItem(
              "winter1",
              JSON.stringify(
                [{ p, off: r.off, date: now }, ...read()].slice(0, 30),
              ),
            );
            say("저장 완료");
          } catch {
            say("저장 공간 확인 필요");
          }
        }}
      >
        내 조합 저장
      </button>
      <button onClick={() => image(true)}>이미지 복사</button>
      <button onClick={() => image(false)}>카드 저장</button>
      <p role="status">{msg}</p></section>
        </div>

          <p>{saved && "기기·건강도 자동 저장됨 · "}새 측정 주차마다 AI 추천 격차를 갱신합니다.</p>
          {mornings.length===2 && <p>아침 6~9시 최저기온 기준 · 오늘 {mornings[0].degree}°C에서 {Math.round(mornings[0].minutes)}분 → 내일 {mornings[1].degree}°C에서 {Math.round(mornings[1].minutes)}분</p>}
          <details className="settings">
          <summary>세부 조건 조정</summary>
          <div className="chips cityChips">
            {Object.entries(cities).map(([s, [n]]) => (
              <a
                key={s}
                aria-current={s === city}
                href={
                  "?city=" +
                  s +
                  "&c=" +
                  (tab?.key || "") +
                  "&id=" +
                  (item?.id || "")
                }
              >
                {n}
              </a>
            ))}
          </div>

          <div className="chips">
            {tabs.map((t) => (
              <a
                key={t.key}
                aria-current={tab === t}
                href={"?city=" + city + "&c=" + t.key}
              >
                {t.kind === "스마트폰" && !tabs.some((v) => v.kind === "태블릿")
                  ? "폰·태블릿"
                  : t.kind}
              </a>
            ))}
          </div>

          <p>
            측정 주차 {week || "조회 지연"} ·{" "}
            <a href={original("c", tab?.key || "")} target="_blank" rel="noopener noreferrer">GenRank.com 원문 ↗</a> ·{" "}
            <a href="https://open-meteo.com/">Open-Meteo ↗</a>
          </p>
          <div className="fields">
            <label>
              귀가 시각
              <input
                type="time"
                required
                value={p.home}
                onChange={(e) =>
                  e.target.value && change({ home: e.target.value })
                }
              />
            </label>
            <label>
              상온 기준 {unit}
              <input
                type="number"
                min=".1"
                max="1000"
                step=".1"
                value={p.hours}
                onChange={(e) =>
                  change({
                    hours: Math.min(1000, Math.max(0.1, +e.target.value)),
                  })
                }
              />
            </label>
            <label>
              사용 패턴
              <select
                value={p.usage}
                onChange={(e) => change({ usage: +e.target.value })}
              >
                {["대기·연락", "지도·내비", "영상", "촬영", "게임"].map(
                  (s, i) => (
                    <option key={s} value={[0.55, 1.25, 1.1, 1.45, 1.65][i]}>
                      {s}
                    </option>
                  ),
                )}
              </select>
            </label>
            <label>
              배터리 건강도
              <select
                value={p.health}
                onChange={(e) => change({ health: +e.target.value })}
              >
                {[100, 90, 80, 70].map((n) => (
                  <option value={n} key={n}>
                    {n}%
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            야외 노출 {p.outside}%
            <input
              type="range"
              value={p.outside}
              onChange={(e) => change({ outside: +e.target.value })}
            />
          </label>
          <label>
            수동 기온 {temp}°C
            <input
              type="range"
              min="-25"
              max="35"
              value={temp}
              onChange={(e) => change({ manual: +e.target.value })}
            />
          </label>
          {p.manual !== null && (
            <button onClick={() => change({ manual: null })}>
              실시간 예보로 복원
            </button>
          )}
          <p>
            {p.kind === "전기차"
              ? "예상 거리 " + ((r.off * 40) / 60).toFixed(1) + "km · 시속 40km"
              : p.kind === "보조배터리"
                ? "추가 충전 " + (r.off / 450).toFixed(2) + "회"
                : ""}{" "}
            분야 평균 가정 · 자정 이후 마지막 예보 유지
          </p>
        </details>
      </div>
      
    </>
  );
}
export function Saved() {
  const [list, set] = useState<Entry[]>([]),
    [temps, update] = useState<Record<string, number[]>>({});
  useEffect(() => {
    try {
      const entries = read();
      set(entries);
      for (const city of new Set(entries.map((e) => e.p.city)))
        fetch("/api/weather?city=" + city)
          .then((r) => r.json())
          .then((w) => update((prev) => ({ ...prev, [city]: w.temps })));
    } catch {}
  }, []);
  return (
    <>
      {!list.length && <p>저장된 외출이 없습니다.</p>}
      {list.map(({ p, date, off }, i) => {
        const r =
          temps[p.city]?.length &&
          simulate({ ...p, manual: null }, temps[p.city], Date.now());
        return (
          <article key={date}>
            <b>
              {p.name} · {cities[p.city][0]} · {p.power}% · 건강도 {p.health}%
            </b>
            <small>{new Date(date).toLocaleString("ko-KR")}</small>
            {r && (
              <p>
                오늘 {clock(r.start + r.off)} 예상 · 이전보다{" "}
                {Math.abs(Math.round(off - r.off))}분{" "}
                {off > r.off ? "빨리" : "늦게"} 꺼져요
              </p>
            )}
            <a href={"/?city=" + p.city + "&resume=" + i}>열기 →</a>
            {r && (
              <button onClick={() => alarm(Date.now(), r.off)}>
                알람 .ics
              </button>
            )}
            <button
              onClick={() => {
                const next = list.filter((v) => v !== list[i]);
                localStorage.setItem("winter1", JSON.stringify(next));
                set(next);
              }}
            >
              삭제
            </button>
          </article>
        );
      })}
    </>
  );
}
function Chart({ r }: { r: ReturnType<typeof simulate> }) {
  const limit = Math.ceil(Math.min(r.end + 60, Math.max(r.off + 120, 360)));
  const x = (i: number) => 52 + (490 * i) / limit;
  const visible = r.curve.slice(0, limit + 1);
  const danger = visible.filter((v) => v.risk);
  const ticks = Array.from(
    { length: Math.ceil(limit / 120) },
    (_, i) => i * 120,
  );
  const spacing = Math.ceil(ticks.length / 6);
  return (
    <>
      <svg
        viewBox="0 0 600 246"
        aria-label="시간별 예상 잔량"
        role="img"
        fill="white"
        fontSize="19"
      >
        {[100, 50, 0].map((n) => (
          <g key={n}>
            <text x="46" y={192 - n * 1.4} textAnchor="end">
              {n}%
            </text>
            <path
              d={"M52 " + (185 - n * 1.4) + "H542"}
              stroke="#739398"
              strokeDasharray="4 6"
            />
          </g>
        ))}
        <polygon fill="#67edc1" opacity=".12" points={["52,185",...visible.map(v=>x(v.i)+","+(185-v.remaining*1.4)),x(visible.at(-1)?.i ?? 0)+",185"].join(" ")}/>
        {danger.map((v) => (
          <rect
            key={v.i}
            x={x(v.i)}
            width={490 / limit + 0.3}
            y="45"
            height="140"
            fill="#ff6868" opacity=".42"
          />
        ))}
        {(["room", "remaining"] as const).map((k) => (
          <polyline
            key={k}
            fill="none"
            stroke={k === "room" ? "#cedadc" : "#70ffca"}
            strokeWidth="4"
            strokeDasharray={k === "room" ? "9 6" : undefined}
            points={visible
              .filter((v) => v.i <= (k === "room" ? r.normal : r.off) + 1)
              .map((v) => x(v.i) + "," + (185 - v[k] * 1.4))
              .join(" ")}
          />
        ))}
        <path
          d={"M" + x(Math.min(limit, r.end)) + " 32V195"}
          stroke="#ffd57b"
          strokeWidth="2"
        />
        <text
          x={Math.max(175, x(Math.min(limit, r.end)))}
          y="24"
          textAnchor="end"
          fill="#ffd57b"
        >
          귀가 {clock((r.start + r.end) % 1440)}
          {r.end > limit ? " →" : ""}
        </text>
        {r.off <= limit && (
          <g>
            <circle cx={x(r.off)} cy="185" r="7" fill="#ff8585" />
            <rect
              x={Math.max(125, Math.min(485, x(r.off))) - 64}
              y="140"
              width="128"
              height="27"
              rx="6"
              fill="#052E38"
            />
            <text
              x={Math.max(125, Math.min(485, x(r.off)))}
              y="161"
              textAnchor="middle"
              fill="#ffb0aa"
            >
              {clock((r.start + r.off) % 1440)} 꺼짐
            </text>
          </g>
        )}
        {ticks.map(
          (i, j) =>
            j % spacing === 0 && (
              <text key={i} x={x(i)} y="226" textAnchor="middle">
                {clock((r.start + i) % 1440)}
              </text>
            ),
        )}
      </svg>
      <small>
        <i/>예상 잔량 <i/>상온 20°C 
        {danger.length > 0 && " · 붉은 영역은 급방전 위험"}
      </small>
    </>
  );
}

function WinterNight(){
  return <svg className="skyline" viewBox="0 0 230 160" aria-hidden="true">
    <circle cx="162" cy="38" r="23" fill="#ffebba"/>
    <circle cx="152" cy="30" r="21" fill="#052e38"/>
    {Array.from({length:33},(_,i)=><circle key={i} cx={12+i*71%218} cy={i*43%94} r={i%3===0?1.45:.75} fill="#cff4ed"/>)}
    <path fill="#19515a" d="M0 160L78 113 106 92 122 98 184 62 199 75 230 55V160Z"/>
    <path fill="#81bdbd" d="M151 81L184 62 199 75 182 69 173 76 174 71Z"/>
    <g fill="#32747a"><path d="M75 152V113H96V152H103V79H121V152H153V96H168V152H197V82H230V160Z"/>
    <path d="M138 125L142 62H139V53H143V31H145V53H149V62H146L150 125Z"/></g>
    {[22,34,47,38,70,52,40,64].map((h,i)=><g key={i} transform={"translate("+(34+i*25)+" "+(160-h)+")"}>
      <rect width="25" height={h} fill={i%2?"#0a404b":"#082834"}/>
      <rect width="25" height="2" fill="#9ecfce"/>
      {Array.from({length:Math.floor(h/10)*3},(_,j)=><rect key={j} x={4+j%3*7} y={6+Math.floor(j/3)*10} width="3" height="4" fill={(i*7+j*13)%5===0?"#ffcf81":"#26606a"}/>)}
    </g>)}
  </svg>
}
