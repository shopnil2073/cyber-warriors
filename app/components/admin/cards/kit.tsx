"use client";

import React, { useEffect, useRef, useState } from "react";
import { type Adjust, NO_ADJUST, PALETTE, type Theme, exportPng, fileSafe, fileToDataUrl, toDataUrl } from "../../../lib/cw/cards";
import { inputCls } from "../../ui/auth-ui";

export function useDataUrl(url?: string | null) {
  const [d, setD] = useState<string | null>(null);
  useEffect(() => {
    let off = false;
    setD(null);
    if (!url) return;
    toDataUrl(url).then((v) => !off && setD(v)).catch(() => !off && setD(url));
    return () => { off = true; };
  }, [url]);
  return d;
}

/* ---------- preview stage (scaled preview, full-size export node) ---------- */
export function Stage({ w, h, nodeRef, children }: { w: number; h: number; nodeRef: React.RefObject<HTMLDivElement | null>; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const calc = () => setScale(Math.min(1, el.clientWidth / w));
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(el);
    return () => ro.disconnect();
  }, [w]);
  return (
    <div ref={box} className="w-full overflow-hidden bg-black/40 shadow-[inset_0_0_0_1px_var(--line)]" style={{ height: h * scale }}>
      <div style={{ width: w, height: h, transform: `scale(${scale})`, transformOrigin: "top left" }}>
        <div ref={nodeRef} style={{ width: w, height: h }}>{children}</div>
      </div>
    </div>
  );
}

/* ---------- card visuals ---------- */
export function CardFrame({ w, h, theme, children, footer = "CYBER-WARRIORS.XYZ" }: { w: number; h: number; theme: Theme; children: React.ReactNode; footer?: string | false }) {
  const p = PALETTE[theme];
  return (
    <div style={{
      width: w, height: h, position: "relative", overflow: "hidden", color: p.fg,
      background: `radial-gradient(90% 60% at 50% 0%, ${p.glow}, transparent 65%), radial-gradient(70% 50% at 50% 100%, ${p.glow}, transparent 70%), ${p.bg}`,
    }}>
      {children}
      <div style={{ position: "absolute", inset: 22, border: `2px solid ${p.line}`, pointerEvents: "none" }} />
      <div style={{ position: "absolute", inset: 32, border: `1px solid ${p.line2}`, pointerEvents: "none" }} />
      {footer && (
        <div className="font-display" style={{ position: "absolute", left: 0, right: 0, bottom: 46, textAlign: "center", fontSize: 20, fontWeight: 700, letterSpacing: "0.4em", color: p.gold }}>
          {footer}
        </div>
      )}
    </div>
  );
}

export function CardLogo({ theme, height }: { theme: Theme; height: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={theme === "dark" ? "/brand/logo-dark.jpg" : "/brand/logo-light.jpg"} alt=""
      style={{ height, width: "auto", display: "block", mixBlendMode: theme === "dark" ? "lighten" : "multiply" }} />
  );
}

export function PhotoFrame({ src, adjust, style, children }: { src?: string | null; adjust: Adjust; style?: React.CSSProperties; children?: React.ReactNode }) {
  return (
    <div style={{ position: "relative", overflow: "hidden", ...style }}>
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" style={{
          position: "absolute", left: "50%", top: "50%", width: "100%", height: "100%", objectFit: "cover",
          transform: `translate(-50%, -50%) translate(${adjust.x}px, ${adjust.y}px) scale(${adjust.zoom})`,
        }} />
      )}
      {children}
    </div>
  );
}

/* ---------- control panel pieces ---------- */
export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="cw-panel space-y-3 p-4">
      <h3 className="text-xs font-bold uppercase tracking-widest text-gold">{title}</h3>
      {children}
    </div>
  );
}

export function TextField({ label, value, onChange, multiline, max = 120 }: { label: string; value: string; onChange: (v: string) => void; multiline?: boolean; max?: number }) {
  return (
    <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
      {label}
      {multiline
        ? <textarea rows={4} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} className={`${inputCls} mt-1 normal-case tracking-normal`} />
        : <input value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} className={`${inputCls} mt-1 normal-case tracking-normal`} />}
    </label>
  );
}

export function Slider({ label, value, min, max, step = 1, onChange }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void }) {
  return (
    <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
      {label} <span className="text-gold">{value}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 w-full accent-[#d4af37]" />
    </label>
  );
}

export function AdjustControls({ value, onChange }: { value: Adjust; onChange: (a: Adjust) => void }) {
  return (
    <div className="space-y-2">
      <Slider label="Zoom" value={value.zoom} min={0.5} max={4} step={0.01} onChange={(zoom) => onChange({ ...value, zoom })} />
      <Slider label="Move left / right" value={value.x} min={-500} max={500} onChange={(x) => onChange({ ...value, x })} />
      <Slider label="Move up / down" value={value.y} min={-500} max={500} onChange={(y) => onChange({ ...value, y })} />
      <button type="button" onClick={() => onChange(NO_ADJUST)} className="cw-btn-ghost px-3 py-1.5 text-[11px] font-bold uppercase">Reset position</button>
    </div>
  );
}

export function ImageInput({ label, onData }: { label: string; onData: (dataUrl: string) => void }) {
  return (
    <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
      {label}
      <input type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block text-sm text-muted file:mr-3 file:border-0 file:bg-elevated file:px-3 file:py-2 file:font-bold file:text-gold"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          if (f.size > 8 * 1024 * 1024) return void alert("The image must be under 8 MB.");
          onData(await fileToDataUrl(f));
          e.target.value = "";
        }} />
    </label>
  );
}

export function ThemeToggle({ value, onChange }: { value: Theme; onChange: (t: Theme) => void }) {
  return (
    <div className="flex gap-2">
      {(["dark", "light"] as Theme[]).map((t) => (
        <button key={t} type="button" onClick={() => onChange(t)}
          className={`flex-1 px-3 py-2 text-xs font-bold uppercase tracking-wider ${value === t ? "cw-btn-gold" : "cw-btn-ghost"}`}>
          {t} card
        </button>
      ))}
    </div>
  );
}

export function ExportButton({ nodeRef, w, h, name }: { nodeRef: React.RefObject<HTMLDivElement | null>; w: number; h: number; name: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function go() {
    if (!nodeRef.current) return;
    setBusy(true); setErr("");
    try { await exportPng(nodeRef.current, w, h, `${fileSafe(name)}.png`); }
    catch (e: any) { setErr(e?.message ?? "Export failed. Try again."); }
    setBusy(false);
  }
  return (
    <div>
      <button onClick={go} disabled={busy} className="cw-btn-gold w-full py-3 text-sm font-bold uppercase disabled:opacity-60">
        {busy ? "Rendering..." : `Download PNG (${w}×${h})`}
      </button>
      {err && <p className="mt-2 text-xs text-live">{err}</p>}
    </div>
  );
}

export function StudioLayout({ controls, preview }: { controls: React.ReactNode; preview: React.ReactNode }) {
  return (
    <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
      <div className="space-y-4">{controls}</div>
      <div className="space-y-3 lg:sticky lg:top-20 lg:self-start">{preview}</div>
    </div>
  );
}