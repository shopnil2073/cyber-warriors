"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { motion } from "motion/react";

export type Pt = { t: string; views: number; visitors: number };
export const GOLD = "#d4af37";
export const GOLD2 = "#f3d98a";
export const SKY = "#7dd3fc";
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function useCountUp(value: number, ms = 900) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min((t - t0) / ms, 1);
      setV(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return v;
}

const parts = (t: string) => {
  const [d, tm] = t.split("T");
  const [Y, M, D] = d.split("-").map(Number);
  return { Y, M, D, H: tm.slice(0, 2) };
};
export function shortLabel(t: string, b: string) {
  const p = parts(t);
  if (b === "hour") return `${p.H}:00`;
  if (b === "month") return `${MON[p.M - 1]} ${p.Y}`;
  if (b === "year") return String(p.Y);
  return `${MON[p.M - 1]} ${p.D}`;
}
export function fullLabel(t: string, b: string) {
  const p = parts(t);
  const dow = DOW[new Date(Date.UTC(p.Y, p.M - 1, p.D)).getUTCDay()];
  if (b === "hour") return `${p.D} ${MON[p.M - 1]} ${p.Y}, ${p.H}:00–${p.H}:59`;
  if (b === "day") return `${dow}, ${p.D} ${MON[p.M - 1]} ${p.Y}`;
  if (b === "week") return `Week of ${p.D} ${MON[p.M - 1]} ${p.Y}`;
  if (b === "month") return `${MON[p.M - 1]} ${p.Y}`;
  return String(p.Y);
}

const niceMax = (m: number) => {
  if (m <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(m));
  const f = m / pow;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * pow;
};
const smooth = (pts: number[][]) => {
  if (!pts.length) return "";
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const dx = (x1 - x0) / 2;
    d += ` C ${x0 + dx} ${y0}, ${x1 - dx} ${y1}, ${x1} ${y1}`;
  }
  return d;
};

/* ---------------- main chart ---------------- */
export function AreaChart({ pts, bucket, showViews, showVisitors }: { pts: Pt[]; bucket: string; showViews: boolean; showVisitors: boolean }) {
  const W = 900, H = 320, L = 46, R = 16, T = 18, B = 34;
  const iw = W - L - R, ih = H - T - B;
  const uid = useId().replace(/:/g, "");
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const n = pts.length;
  const max = niceMax(Math.max(1, ...pts.map((p) => Math.max(showViews ? p.views : 0, showVisitors ? p.visitors : 0))));
  const x = (i: number) => L + (n < 2 ? iw / 2 : (i / (n - 1)) * iw);
  const y = (v: number) => T + ih - (v / max) * ih;
  const line = (k: "views" | "visitors") => smooth(pts.map((p, i) => [x(i), y(p[k])]));
  const area = (k: "views" | "visitors") => `${line(k)} L ${x(n - 1)} ${T + ih} L ${x(0)} ${T + ih} Z`;
  const step = Math.max(1, Math.ceil(n / 7));

  const move = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || !n) return;
    const px = ((clientX - r.left) / r.width) * W;
    const i = n < 2 ? 0 : Math.round(((px - L) / iw) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };

  const series: { k: "views" | "visitors"; c: string; on: boolean }[] = [
    { k: "visitors", c: SKY, on: showVisitors },
    { k: "views", c: GOLD, on: showViews },
  ];
  const hp = hover != null ? pts[hover] : null;

  return (
    <div className="relative">
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="w-full touch-pan-y select-none"
        onMouseMove={(e) => move(e.clientX)} onMouseLeave={() => setHover(null)}
        onTouchMove={(e) => move(e.touches[0].clientX)} onTouchEnd={() => setHover(null)}>
        <defs>
          {series.map((s) => (
            <linearGradient key={s.k} id={`${uid}-${s.k}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.c} stopOpacity="0.38" />
              <stop offset="100%" stopColor={s.c} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>
        {[0, 1, 2, 3, 4].map((g) => {
          const v = (max / 4) * g;
          return (
            <g key={g}>
              <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity={g === 0 ? 0.3 : 0.1} strokeDasharray={g === 0 ? "" : "4 6"} />
              <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="currentColor" opacity="0.55">{Math.round(v)}</text>
            </g>
          );
        })}
        {pts.map((p, i) => (i % step === 0 ? (
          <text key={i} x={x(i)} y={H - 10} textAnchor="middle" fontSize="11" fill="currentColor" opacity="0.55">{shortLabel(p.t, bucket)}</text>
        ) : null))}

        {n > 0 && series.filter((s) => s.on).map((s) => (
          <g key={s.k}>
            {n > 1 && <motion.path d={area(s.k)} fill={`url(#${uid}-${s.k})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5, duration: 0.8 }} />}
            {n > 1 && (
              <motion.path d={line(s.k)} fill="none" stroke={s.c} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"
                style={{ filter: `drop-shadow(0 0 6px ${s.c})` }}
                initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, ease: "easeOut" }} />
            )}
            {n === 1 && <circle cx={x(0)} cy={y(pts[0][s.k])} r={5} fill={s.c} />}
          </g>
        ))}

        {hover != null && hp && (
          <g pointerEvents="none">
            <line x1={x(hover)} x2={x(hover)} y1={T} y2={T + ih} stroke={GOLD} strokeOpacity="0.5" strokeDasharray="3 4" />
            {series.filter((s) => s.on).map((s) => (
              <circle key={s.k} cx={x(hover)} cy={y(hp[s.k])} r={5.5} fill="#0b0b0d" stroke={s.c} strokeWidth={3} />
            ))}
          </g>
        )}
      </svg>
      {hover != null && hp && (
        <div className="pointer-events-none absolute top-1 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border border-[#d4af37]/40 bg-[#0b0b0d]/95 px-3 py-2 text-xs text-white shadow-xl"
          style={{ left: `${Math.min(88, Math.max(12, (x(hover) / W) * 100))}%` }}>
          <p className="mb-1 font-bold text-[#f3d98a]">{fullLabel(hp.t, bucket)}</p>
          {showViews && <p><span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: GOLD }} />Views: <b>{hp.views.toLocaleString("en-US")}</b></p>}
          {showVisitors && <p><span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: SKY }} />Visitors: <b>{hp.visitors.toLocaleString("en-US")}</b></p>}
        </div>
      )}
    </div>
  );
}

/* ---------------- KPI card ---------------- */
export function Kpi({ label, value, prev, hint }: { label: string; value: number; prev?: number | null; hint?: string }) {
  const n = useCountUp(value);
  const d = prev == null ? null : prev === 0 ? (value > 0 ? 100 : 0) : ((value - prev) / prev) * 100;
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="cw-panel relative overflow-hidden p-4">
      <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#d4af37]/15 blur-2xl" />
      <p className="text-[11px] font-bold uppercase tracking-widest text-muted">{label}</p>
      <p className="font-display mt-1 text-4xl font-bold"><span className="cw-gold-text">{n.toLocaleString("en-US")}</span></p>
      <div className="mt-1 flex items-center gap-2 text-xs">
        {d != null && <span className={`font-bold ${d >= 0 ? "text-win" : "text-live"}`}>{d >= 0 ? "▲" : "▼"} {Math.abs(d).toFixed(0)}%</span>}
        {hint && <span className="text-muted">{hint}</span>}
      </div>
    </motion.div>
  );
}

/* ---------------- devices donut ---------------- */
export function Donut({ data }: { data: { k: string; v: number; color: string }[] }) {
  const total = data.reduce((s, d) => s + d.v, 0);
  const r = 70, C = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg viewBox="0 0 180 180" className="h-44 w-44 shrink-0">
        <circle cx="90" cy="90" r={r} fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="24" />
        {total > 0 && data.map((d, i) => {
          const len = (d.v / total) * C;
          const off = acc;
          acc += len;
          return (
            <motion.circle key={d.k} cx="90" cy="90" r={r} fill="none" stroke={d.color} strokeWidth="24" strokeDashoffset={-off}
              transform="rotate(-90 90 90)" initial={{ strokeDasharray: `0 ${C}` }} animate={{ strokeDasharray: `${len} ${C - len}` }}
              transition={{ duration: 0.9, delay: 0.15 * i }} />
          );
        })}
        <text x="90" y="88" textAnchor="middle" fontSize="26" fontWeight="700" fill="currentColor">{total.toLocaleString("en-US")}</text>
        <text x="90" y="108" textAnchor="middle" fontSize="11" fill="currentColor" opacity="0.6">views</text>
      </svg>
      <div className="space-y-2 text-sm">
        {data.map((d) => (
          <p key={d.k} className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm" style={{ background: d.color }} />
            <span className="capitalize">{d.k}</span>
            <b>{total ? Math.round((d.v / total) * 100) : 0}%</b>
            <span className="text-muted">({d.v.toLocaleString("en-US")})</span>
          </p>
        ))}
        {total === 0 && <p className="text-muted">No data yet</p>}
      </div>
    </div>
  );
}

/* ---------------- ranked bars ---------------- */
export function BarList({ items, onClick }: { items: { k: string; label: string; v: number; sub?: string }[]; onClick?: (k: string) => void }) {
  const max = Math.max(1, ...items.map((i) => i.v));
  const total = items.reduce((s, i) => s + i.v, 0);
  if (!items.length) return <p className="text-sm text-muted">No data yet</p>;
  return (
    <div className="space-y-2.5">
      {items.map((it, i) => (
        <div key={it.k} onClick={onClick ? () => onClick(it.k) : undefined} className={onClick ? "cursor-pointer" : ""}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-medium hover:text-gold">{it.label}</span>
            <span className="shrink-0 text-xs"><b>{it.v.toLocaleString("en-US")}</b> <span className="text-muted">{total ? Math.round((it.v / total) * 100) : 0}%{it.sub ? ` · ${it.sub}` : ""}</span></span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-current/10">
            <motion.div className="h-full rounded-full" style={{ background: `linear-gradient(90deg, ${GOLD}, ${GOLD2})` }}
              initial={{ width: 0 }} animate={{ width: `${(it.v / max) * 100}%` }} transition={{ duration: 0.8, delay: i * 0.05 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------------- peak hours ---------------- */
export function HourBars({ hours }: { hours: number[] }) {
  const max = Math.max(1, ...hours);
  const peak = hours.indexOf(Math.max(...hours));
  return (
    <div>
      <div className="flex h-40 items-end gap-1">
        {hours.map((v, h) => (
          <div key={h} className="group relative flex h-full flex-1 items-end" title={`${String(h).padStart(2, "0")}:00: ${v} views`}>
            <motion.div className="w-full rounded-t-sm" initial={{ height: 0 }} animate={{ height: `${Math.max((v / max) * 100, v ? 4 : 1)}%` }}
              transition={{ duration: 0.6, delay: h * 0.02 }}
              style={{ background: v && h === peak ? `linear-gradient(180deg, ${GOLD2}, ${GOLD})` : "rgba(212,175,55,0.35)" }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-muted">
        {[0, 6, 12, 18, 23].map((h) => <span key={h}>{String(h).padStart(2, "0")}:00</span>)}
      </div>
      {Math.max(...hours) > 0 && <p className="mt-2 text-xs text-muted">Busiest hour (Bangladesh time): <b className="text-gold">{String(peak).padStart(2, "0")}:00–{String(peak).padStart(2, "0")}:59</b></p>}
    </div>
  );
}

export function refLabel(k: string) {
  if (k === "direct") return "Direct / typed link";
  if (k === "internal") return "Inside this site";
  if (/(^|\.)facebook\.com$|(^|\.)fb\.com$|^fb\.me$/.test(k)) return "Facebook";
  if (/google\./.test(k)) return "Google";
  if (/instagram\.com$/.test(k)) return "Instagram";
  if (/(^|\.)t\.co$|twitter\.com$|(^|\.)x\.com$/.test(k)) return "X / Twitter";
  if (/youtube\.com$|youtu\.be$/.test(k)) return "YouTube";
  if (/whatsapp|wa\.me/.test(k)) return "WhatsApp";
  if (/bing\.com$/.test(k)) return "Bing";
  return k;
}

export function countryName(code: string) {
  if (code === "??") return "Unknown";
  try { return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code; } catch { return code; }
}