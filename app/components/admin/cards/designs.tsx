import React from "react";
import { type Adjust, PALETTE, type Theme, initials } from "../../../lib/cw/cards";
import { CardLogo, PhotoFrame } from "./kit";

type Pal = (typeof PALETTE)[Theme];
const goldGrad = (p: Pal) => `linear-gradient(135deg, ${p.gold2} 0%, ${p.gold} 55%, #8a6a14 100%)`;
const INK = "#0b0b0d";
const abs: React.CSSProperties = { position: "absolute" };

function Corners({ c, s = 46, o = 38, t = 4 }: { c: string; s?: number; o?: number; t?: number }) {
  const b = `${t}px solid ${c}`;
  const base: React.CSSProperties = { ...abs, width: s, height: s };
  return (
    <>
      <div style={{ ...base, left: o, top: o, borderLeft: b, borderTop: b }} />
      <div style={{ ...base, right: o, top: o, borderRight: b, borderTop: b }} />
      <div style={{ ...base, left: o, bottom: o, borderLeft: b, borderBottom: b }} />
      <div style={{ ...base, right: o, bottom: o, borderRight: b, borderBottom: b }} />
    </>
  );
}

function Rays({ c, bg, at, n = 40 }: { c: string; bg: string; at: string; n?: number }) {
  const a = 180 / n;
  return (
    <>
      <div style={{ ...abs, inset: 0, background: `repeating-conic-gradient(from 0deg at ${at}, ${c} 0deg ${a}deg, transparent ${a}deg ${a * 2}deg)` }} />
      <div style={{ ...abs, inset: 0, background: `radial-gradient(circle at ${at}, transparent 15%, ${bg} 72%)` }} />
    </>
  );
}

/* ================= 1. MATCH RESULT: broadcast scoreboard ================= */
export function MatchResultArt({ theme, f, imgA, imgB, adjA, adjB }: {
  theme: Theme;
  f: { title: string; stage: string; nameA: string; nameB: string; a: string; b: string; note: string; date: string; motm: string };
  imgA: string | null; imgB: string | null; adjA: Adjust; adjB: Adjust;
}) {
  const p = PALETTE[theme];
  const clipL = "polygon(9% 0, 100% 0, 91% 100%, 0 100%)";
  const clipR = "polygon(0 0, 91% 0, 100% 100%, 9% 100%)";
  const portrait = (name: string, img: string | null, adj: Adjust, left: boolean) => (
    <div style={{ ...abs, top: 236, ...(left ? { left: 44 } : { right: 44 }), width: 400, height: 420 }}>
      <div style={{ ...abs, inset: 0, clipPath: left ? clipL : clipR, background: goldGrad(p) }} />
      <PhotoFrame src={img} adjust={adj} style={{ ...abs, inset: 8, clipPath: left ? clipL : clipR, background: p.panel }}>
        {!img && <div className="font-display" style={{ ...abs, inset: 0, display: "grid", placeItems: "center", fontSize: 150, fontWeight: 700, color: p.gold }}>{initials(name)}</div>}
        <div style={{ ...abs, inset: 0, background: "linear-gradient(180deg, transparent 60%, rgba(0,0,0,0.6))" }} />
      </PhotoFrame>
      <div className="font-display" style={{ ...abs, bottom: -30, ...(left ? { left: 16 } : { right: 16 }), maxWidth: 370, transform: "skewX(-10deg)", background: p.bg, border: `3px solid ${p.gold}`, padding: "8px 26px", fontSize: name.length > 14 ? 30 : 38, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name}</div>
    </div>
  );
  return (
    <div style={{ width: 1080, height: 1080, position: "relative", overflow: "hidden", background: p.bg, color: p.fg }}>
      <div style={{ ...abs, inset: 0, background: `radial-gradient(70% 45% at 50% 0%, ${p.glow}, transparent 70%)` }} />
      <div style={{ ...abs, inset: 0, background: "linear-gradient(115deg, rgba(212,175,55,0.10) 0 38%, transparent 38% 62%, rgba(212,175,55,0.10) 62% 100%)" }} />
      <div style={{ ...abs, left: 534, top: -60, width: 8, height: 1240, background: goldGrad(p), transform: "rotate(14deg)", opacity: 0.85 }} />
      <div style={{ ...abs, left: 560, top: -60, width: 3, height: 1240, background: p.gold, transform: "rotate(14deg)", opacity: 0.5 }} />
      <Corners c={p.gold} />

      <div style={{ ...abs, left: 70, right: 70, top: 56, display: "flex", alignItems: "center", gap: 24 }}>
        <CardLogo theme={theme} height={96} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="font-display" style={{ fontSize: f.title.length > 26 ? 40 : 52, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", lineHeight: 1, color: p.gold2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{f.title}</div>
          <div style={{ marginTop: 10, display: "inline-block", transform: "skewX(-12deg)", background: goldGrad(p), color: INK, padding: "4px 24px", fontSize: 24, fontWeight: 800, letterSpacing: "0.2em", textTransform: "uppercase" }}>{f.stage || "FULL TIME"}</div>
        </div>
      </div>

      {portrait(f.nameA, imgA, adjA, true)}
      {portrait(f.nameB, imgB, adjB, false)}

      <div style={{ ...abs, left: 0, right: 0, top: 692, textAlign: "center", fontSize: 22, letterSpacing: "0.6em", color: p.gold, fontWeight: 700 }}>FULL TIME</div>
      <div style={{ ...abs, left: 200, top: 725, width: 680, height: 170, transform: "skewX(-8deg)", background: goldGrad(p), boxShadow: `0 0 60px ${p.glow}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div className="font-display" style={{ transform: "skewX(8deg)", fontSize: 140, fontWeight: 800, color: INK, lineHeight: 1, whiteSpace: "nowrap" }}>
          {f.a} <span style={{ opacity: 0.5 }}>–</span> {f.b}
        </div>
      </div>
      {f.note && <div style={{ ...abs, left: 0, right: 0, top: 912, textAlign: "center" }}><span style={{ display: "inline-block", padding: "6px 30px", border: `2px solid ${p.gold}`, color: p.gold, fontSize: 24, letterSpacing: "0.25em", fontWeight: 700, textTransform: "uppercase" }}>{f.note}</span></div>}
      <div style={{ ...abs, left: 0, right: 0, top: 968, textAlign: "center", fontSize: 24, letterSpacing: "0.18em", textTransform: "uppercase", color: p.muted }}>
        {f.date}{f.date && f.motm ? "   ·   " : ""}{f.motm && <span style={{ color: p.fg }}>MOTM <span style={{ color: p.gold }}>{f.motm}</span></span>}
      </div>
      <div className="font-display" style={{ ...abs, left: 0, right: 0, bottom: 40, textAlign: "center", fontSize: 18, letterSpacing: "0.4em", color: p.gold, fontWeight: 700 }}>CYBER-WARRIORS.XYZ</div>
    </div>
  );
}

/* ================= 2. BRACKET: connector board ================= */
export type BTie = { id: string; next: string | null; a: string; b: string; sa: string; sb: string; win: "A" | "B" | null };
export type BRound = { label: string; ties: BTie[] };

export function BracketArt({ theme, title, sub, rounds }: { theme: Theme; title: string; sub: string; rounds: BRound[] }) {
  const p = PALETTE[theme];
  const W = 1600, H = 900, padX = 70, top = 200, bottom = 70;
  const area = H - top - bottom;
  const cols = Math.max(rounds.length, 1);
  const colW = Math.min(330, (W - padX * 2 - (cols - 1) * 80) / cols);
  const gap = cols > 1 ? (W - padX * 2 - cols * colW) / (cols - 1) : 0;
  const xs = rounds.map((_, i) => padX + i * (colW + gap));
  const ys: Record<string, number> = {};
  rounds.forEach((r, ri) => r.ties.forEach((t, i) => {
    let y = top + (i + 0.5) * (area / r.ties.length);
    if (ri > 0) {
      const fed = rounds[ri - 1].ties.filter((x) => x.next === t.id);
      if (fed.length) y = fed.reduce((s, x) => s + ys[x.id], 0) / fed.length;
    }
    ys[t.id] = y;
  }));
  const maxTies = Math.max(1, ...rounds.map((r) => r.ties.length));
  const bh = Math.max(56, Math.min(88, area / maxTies - 12));
  const last = rounds[rounds.length - 1]?.ties[0];
  const champion = last?.win ? (last.win === "A" ? last.a : last.b) : null;

  const row = (name: string, score: string, won: boolean, lost: boolean) => (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "5px 16px", fontSize: 21, fontWeight: won ? 800 : 500, color: won ? p.gold2 : lost ? p.muted : p.fg, background: won ? p.glow : "transparent" }}>
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
      <span style={{ fontWeight: 800 }}>{score}</span>
    </div>
  );

  return (
    <div style={{ width: W, height: H, position: "relative", overflow: "hidden", background: p.bg, color: p.fg }}>
      <div style={{ ...abs, inset: 0, background: `radial-gradient(60% 50% at 50% 0%, ${p.glow}, transparent 70%)` }} />
      <div style={{ ...abs, inset: 0, background: `repeating-linear-gradient(135deg, transparent 0 26px, ${p.line2} 26px 27px)`, opacity: 0.35 }} />
      <Corners c={p.gold} s={60} o={26} />

      <div style={{ ...abs, left: 70, right: 70, top: 44, display: "flex", alignItems: "center", gap: 28 }}>
        <CardLogo theme={theme} height={96} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="font-display" style={{ fontSize: 60, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: p.gold2, lineHeight: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</div>
          <div style={{ marginTop: 8, fontSize: 22, letterSpacing: "0.3em", color: p.muted, textTransform: "uppercase" }}>{sub}</div>
        </div>
        {champion && (
          <div style={{ transform: "skewX(-10deg)", background: goldGrad(p), padding: "12px 34px", color: INK, textAlign: "center" }}>
            <div style={{ fontSize: 17, letterSpacing: "0.35em", fontWeight: 800 }}>CHAMPION</div>
            <div className="font-display" style={{ fontSize: 40, fontWeight: 800, textTransform: "uppercase", lineHeight: 1.05 }}>{champion}</div>
          </div>
        )}
      </div>

      <svg width={W} height={H} style={{ ...abs, left: 0, top: 0 }}>
        {rounds.flatMap((r, ri) => r.ties.map((t) => {
          if (!t.next || ri === rounds.length - 1 || ys[t.next] == null) return null;
          const x1 = xs[ri] + colW, x2 = xs[ri + 1], mid = x1 + (x2 - x1) / 2;
          return <path key={t.id} d={`M${x1} ${ys[t.id]} H${mid} V${ys[t.next]} H${x2}`} fill="none" stroke={p.gold} strokeOpacity={0.55} strokeWidth={2.5} />;
        }))}
      </svg>

      {rounds.length === 0 && <div style={{ ...abs, inset: 0, display: "grid", placeItems: "center", color: p.muted, fontSize: 28 }}>Pick a tournament to build the bracket</div>}
      {rounds.map((r, ri) => (
        <React.Fragment key={r.label + ri}>
          <div className="font-display" style={{ ...abs, left: xs[ri], top: top - 56, width: colW, textAlign: "center", fontSize: 23, fontWeight: 700, letterSpacing: "0.22em", textTransform: "uppercase", color: INK, background: goldGrad(p), padding: "5px 0", transform: "skewX(-10deg)" }}>{r.label}</div>
          {r.ties.map((t) => (
            <div key={t.id} style={{ ...abs, left: xs[ri], top: ys[t.id] - bh / 2, width: colW, height: bh, background: p.panel, border: `1px solid ${p.line}`, display: "flex", flexDirection: "column", justifyContent: "center", boxShadow: t.win ? `0 0 24px ${p.glow}` : "none" }}>
              {t.win && <div style={{ ...abs, left: -1, top: -1, bottom: -1, width: 6, background: goldGrad(p) }} />}
              {row(t.a, t.sa, t.win === "A", t.win === "B")}
              <div style={{ height: 1, background: p.line2 }} />
              {row(t.b, t.sb, t.win === "B", t.win === "A")}
            </div>
          ))}
        </React.Fragment>
      ))}
      <div className="font-display" style={{ ...abs, left: 0, right: 0, bottom: 30, textAlign: "center", fontSize: 18, letterSpacing: "0.4em", color: p.gold, fontWeight: 700 }}>CYBER-WARRIORS.XYZ</div>
    </div>
  );
}

/* ================= 3. BANNER: cinematic ================= */
export function BannerArt({ theme, f, bg, adj, overlay }: {
  theme: Theme; f: { kicker: string; title: string; sub: string; date: string; prize: string; cta: string };
  bg: string | null; adj: Adjust; overlay: number;
}) {
  const p = PALETTE[theme];
  const ov = (a: number) => `rgba(${p.ov},${a})`;
  const plate = (label: string, value: string) => (
    <div style={{ transform: "skewX(-10deg)", background: p.panel, borderLeft: `8px solid ${p.gold}`, padding: "10px 30px 12px 24px", minWidth: 220 }}>
      <div style={{ fontSize: 18, letterSpacing: "0.3em", color: p.muted, fontWeight: 700 }}>{label}</div>
      <div className="font-display" style={{ fontSize: 42, fontWeight: 700, textTransform: "uppercase", lineHeight: 1.05, color: p.fg }}>{value}</div>
    </div>
  );
  return (
    <div style={{ width: 1600, height: 600, position: "relative", overflow: "hidden", background: p.bg, color: p.fg }}>
      <PhotoFrame src={bg} adjust={adj} style={{ ...abs, inset: 0 }} />
      {!bg && (
        <>
          <div style={{ ...abs, inset: 0, background: `radial-gradient(60% 90% at 78% 40%, ${p.glow}, transparent 70%)` }} />
          <div style={{ ...abs, inset: 0, background: `repeating-linear-gradient(120deg, transparent 0 34px, ${p.line2} 34px 35px)`, opacity: 0.5 }} />
        </>
      )}
      <div style={{ ...abs, inset: 0, background: `linear-gradient(90deg, ${ov(overlay / 100)} 0%, ${ov((overlay / 100) * 0.75)} 55%, ${ov(0)} 100%)` }} />
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ ...abs, top: -80, bottom: -80, right: 110 + i * 78, width: 38 - i * 10, transform: "skewX(-18deg)", background: goldGrad(p), opacity: 0.95 - i * 0.28 }} />
      ))}
      <div style={{ ...abs, right: 300, top: 46 }}><CardLogo theme={theme} height={150} /></div>

      <div style={{ ...abs, left: 90, top: 0, bottom: 0, width: 1000, display: "flex", flexDirection: "column", justifyContent: "center", gap: 16 }}>
        <div style={{ alignSelf: "flex-start", transform: "skewX(-12deg)", background: goldGrad(p), color: INK, padding: "5px 26px", fontSize: 24, fontWeight: 800, letterSpacing: "0.32em" }}>{f.kicker}</div>
        <div className="font-display" style={{ fontSize: f.title.length > 22 ? 86 : 116, fontWeight: 700, textTransform: "uppercase", lineHeight: 0.93, letterSpacing: "0.02em", textShadow: `0 6px 30px rgba(0,0,0,0.35)` }}>{f.title}</div>
        <div style={{ width: 220, height: 6, background: goldGrad(p), transform: "skewX(-30deg)" }} />
        <div style={{ fontSize: 30, letterSpacing: "0.22em", color: p.gold2, textTransform: "uppercase", fontWeight: 700 }}>{f.sub}</div>
        <div style={{ display: "flex", gap: 22, marginTop: 4 }}>
          {f.date && plate("DATE", f.date)}
          {f.prize && plate("PRIZE", f.prize)}
        </div>
        {f.cta && <div style={{ alignSelf: "flex-start", transform: "skewX(-12deg)", background: p.fg, color: p.bg, padding: "10px 40px", fontSize: 26, fontWeight: 800, letterSpacing: "0.22em" }}>▶ {f.cta}</div>}
      </div>
      <div style={{ ...abs, inset: 22, border: `2px solid ${p.line}`, pointerEvents: "none" }} />
    </div>
  );
}

/* ================= 4. POSTER: ray burst ================= */
export function PosterArt({ theme, f, bg, adj, overlay }: {
  theme: Theme; f: { kicker: string; title: string; format: string; date: string; prize: string; details: string; cta: string };
  bg: string | null; adj: Adjust; overlay: number;
}) {
  const p = PALETTE[theme];
  const words = f.title.trim().split(/\s+/).filter(Boolean);
  const half = Math.ceil(words.length / 2);
  const lines = words.length <= 3 ? words : [words.slice(0, half).join(" "), words.slice(half).join(" ")];
  const longest = Math.max(6, ...lines.map((l) => l.length));
  const size = Math.max(70, Math.min(170, 1650 / longest));
  const infos = [["FORMAT", f.format], ["DATE", f.date], ["PRIZE", f.prize]].filter(([, v]) => v);
  return (
    <div style={{ width: 1080, height: 1350, position: "relative", overflow: "hidden", background: p.bg, color: p.fg }}>
      <PhotoFrame src={bg} adjust={adj} style={{ ...abs, inset: 0 }} />
      <div style={{ ...abs, inset: 0, background: `rgba(${p.ov},${overlay / 100})` }} />
      {!bg && <Rays c={p.line2} bg={p.bg} at="50% 34%" />}
      <div style={{ ...abs, inset: 0, background: `radial-gradient(60% 40% at 50% 28%, ${p.glow}, transparent 70%)` }} />
      <Corners c={p.gold} s={70} o={36} />

      <div style={{ ...abs, inset: 0, padding: "84px 90px 90px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        <CardLogo theme={theme} height={140} />
        <div style={{ marginTop: 30, transform: "skewX(-12deg)", background: goldGrad(p), color: INK, padding: "6px 34px", fontSize: 26, fontWeight: 800, letterSpacing: "0.34em" }}>{f.kicker}</div>
        <div style={{ marginTop: 30 }}>
          {lines.map((l, i) => (
            <div key={i} className="font-display" style={{ fontSize: size, fontWeight: 800, textTransform: "uppercase", lineHeight: 0.92, letterSpacing: "0.015em", color: i === lines.length - 1 ? p.gold2 : p.fg, textShadow: "0 8px 30px rgba(0,0,0,0.35)" }}>{l}</div>
          ))}
        </div>
        <div style={{ width: 200, height: 6, background: goldGrad(p), margin: "28px 0", transform: "skewX(-30deg)" }} />
        {infos.length > 0 && (
          <div style={{ width: "100%", display: "grid", gridTemplateColumns: `repeat(${infos.length}, 1fr)`, gap: 18 }}>
            {infos.map(([k, v]) => (
              <div key={k} style={{ background: p.panel, border: `2px solid ${p.line}`, borderTop: `8px solid ${p.gold}`, padding: "14px 12px 18px" }}>
                <div style={{ fontSize: 20, letterSpacing: "0.32em", color: p.muted, fontWeight: 700 }}>{k}</div>
                <div className="font-display" style={{ marginTop: 6, fontSize: 38, fontWeight: 700, textTransform: "uppercase", lineHeight: 1.05 }}>{v}</div>
              </div>
            ))}
          </div>
        )}
        <div style={{ marginTop: 34, display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", fontSize: 30 }}>
          {f.details.split("\n").filter(Boolean).map((l, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 16, color: p.fg }}>
              <span style={{ width: 16, height: 16, background: p.gold, transform: "rotate(45deg)", flexShrink: 0 }} />{l}
            </div>
          ))}
        </div>
        {f.cta && (
          <div style={{ marginTop: "auto", width: "100%", transform: "skewX(-8deg)", background: goldGrad(p), color: INK, padding: "20px 0", fontSize: 40, fontWeight: 800, letterSpacing: "0.25em", boxShadow: `0 0 50px ${p.glow}` }}>▶ {f.cta}</div>
        )}
      </div>
    </div>
  );
}

/* ================= 5. ACHIEVEMENT: sunburst trophy card ================= */
export function AchievementArt({ theme, f, photo, adj }: {
  theme: Theme; f: { headline: string; name: string; tournament: string; date: string; stat: string }; photo: string | null; adj: Adjust;
}) {
  const p = PALETTE[theme];
  const oct = "polygon(30% 0, 70% 0, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0 70%, 0 30%)";
  return (
    <div style={{ width: 1080, height: 1080, position: "relative", overflow: "hidden", background: p.bg, color: p.fg }}>
      <Rays c={p.line2} bg={p.bg} at="50% 47%" n={30} />
      <div style={{ ...abs, inset: 0, background: `radial-gradient(45% 40% at 50% 47%, ${p.glow}, transparent 70%)` }} />
      <div style={{ ...abs, left: 150, top: 215, width: 780, height: 780, borderRadius: "50%", border: `3px solid ${p.line}` }} />
      <div style={{ ...abs, left: 250, top: 315, width: 580, height: 580, border: `2px solid ${p.line2}`, transform: "rotate(45deg)" }} />
      <Corners c={p.gold} s={64} o={34} />

      <div style={{ ...abs, left: 0, right: 0, top: 50, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <CardLogo theme={theme} height={92} />
        <div style={{ marginTop: 10, fontSize: 28, letterSpacing: "0.8em", color: p.gold }}>★ ★ ★ ★ ★</div>
        <div className="font-display" style={{ marginTop: 4, fontSize: f.headline.length > 14 ? 84 : 116, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", lineHeight: 1, color: p.gold2, textShadow: `0 0 40px ${p.glow}` }}>{f.headline}</div>
      </div>

      <div style={{ ...abs, left: 290, top: 322, width: 500, height: 500, filter: `drop-shadow(0 0 40px ${p.glow})` }}>
        <div style={{ ...abs, inset: 0, clipPath: oct, background: goldGrad(p) }} />
        <PhotoFrame src={photo} adjust={adj} style={{ ...abs, inset: 10, clipPath: oct, background: p.panel }}>
          {!photo && <div className="font-display" style={{ ...abs, inset: 0, display: "grid", placeItems: "center", fontSize: 180, fontWeight: 700, color: p.gold }}>{initials(f.name)}</div>}
        </PhotoFrame>
      </div>

      <div style={{ ...abs, left: 0, right: 0, top: 800, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div className="font-display" style={{ transform: "skewX(-10deg)", background: goldGrad(p), color: INK, padding: "6px 64px", fontSize: f.name.length > 16 ? 56 : 72, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.04em", lineHeight: 1.05, maxWidth: 940, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{f.name}</div>
        <div style={{ marginTop: 14, fontSize: 28, letterSpacing: "0.22em", color: p.gold2, textTransform: "uppercase", fontWeight: 700 }}>{f.tournament}</div>
        {(f.date || f.stat) && <div style={{ marginTop: 8, fontSize: 22, letterSpacing: "0.15em", color: p.muted, textTransform: "uppercase" }}>{[f.date, f.stat].filter(Boolean).join("  ·  ")}</div>}
      </div>
    </div>
  );
}