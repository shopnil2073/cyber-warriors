"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { storageUrl } from "../../lib/cw/format";
import Logo from "../ui/Logo";

type Slide = {
  id: string; image_path: string; mobile_image_path: string | null;
  title: string | null; subtitle: string | null; link_url: string | null;
};

const INTERVAL = 4000; // auto change every 4 seconds, then repeat from the first
const FADE = 0.8;

// <picture> picks the phone image below 640px and the desktop image above it (no flicker)
function Art({ s }: { s: Slide }) {
  const desk = storageUrl("hero", s.image_path);
  const mob = storageUrl("hero", s.mobile_image_path);
  if (!desk) return null;
  return (
    <>
      {/* soft full-colour fill for any empty edges (never black bars) */}
      <picture>
        {mob && <source media="(max-width: 639px)" srcSet={mob} />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={desk} alt="" aria-hidden="true"
          className={`absolute inset-0 h-full w-full scale-110 object-cover blur-2xl ${mob ? "max-sm:hidden" : ""}`} />
      </picture>
      <picture>
        {mob && <source media="(max-width: 639px)" srcSet={mob} />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={desk} alt={s.title ?? ""}
          className={`absolute inset-0 h-full w-full ${mob ? "max-sm:object-cover sm:object-contain" : "object-contain"}`} />
      </picture>
    </>
  );
}

export default function HeroSlider({ slides }: { slides: Slide[] }) {
  const reduce = useReducedMotion();
  const [st, setSt] = useState({ i: 0, t: 0 });
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const n = slides.length;

  const step = (d: number) => setSt((p) => ({ i: (p.i + d + n) % n, t: p.t + 1 }));

  useEffect(() => {
    if (n < 2 || paused) return;
    const t = setInterval(() => setSt((p) => ({ i: (p.i + 1) % n, t: p.t + 1 })), INTERVAL);
    return () => clearInterval(t);
  }, [n, paused]);

  // preload the next slide so the change is instant
  useEffect(() => {
    if (n < 2) return;
    const nx = slides[(st.i + 1) % n];
    [nx.image_path, nx.mobile_image_path].forEach((p) => {
      const u = storageUrl("hero", p);
      if (u) { const im = new window.Image(); im.src = u; }
    });
  }, [st.i, n, slides]);

  if (n === 0) {
    return (
      <section className="cw-panel mx-auto mt-4 flex max-w-6xl flex-col items-center gap-5 px-6 py-16 text-center">
        <Logo className="h-24 w-auto" alt="Cyber Warriors Club" />
        <h1 className="font-display text-4xl font-bold uppercase tracking-wide sm:text-6xl">
          <span className="cw-gold-text">Cyber Warriors Club</span>
        </h1>
        <p className="max-w-xl text-sm text-muted">Compete. Rise through the ranks. Write your name in gold.</p>
        <div className="flex gap-3">
          <Link href="/event" className="cw-btn-gold px-6 py-2.5 text-sm font-bold uppercase">Tournaments</Link>
          <Link href="/ranking" className="cw-btn-ghost px-6 py-2.5 text-sm font-bold uppercase">Ranking</Link>
        </div>
      </section>
    );
  }

  const s = slides[st.i];
  const hasCaption = !!(s.title || s.subtitle);

  const withLink = (node: React.ReactNode) =>
    s.link_url ? (
      s.link_url.startsWith("/") ? <Link href={s.link_url}>{node}</Link>
        : <a href={s.link_url} target="_blank" rel="noopener noreferrer">{node}</a>
    ) : node;

  return (
    <section
      className="mx-auto max-w-6xl sm:mt-4"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; setPaused(true); }}
      onTouchEnd={(e) => {
        const x0 = touchX.current;
        touchX.current = null;
        setPaused(false);
        if (x0 == null) return;
        const dx = e.changedTouches[0].clientX - x0;
        if (Math.abs(dx) > 45) step(dx < 0 ? 1 : -1);
      }}
    >
      {/* phone: square (1:1) · laptop/tablet: 16:9 */}
      <div className="relative aspect-square overflow-hidden bg-surface sm:aspect-video">
        <AnimatePresence initial={false}>
          <motion.div
            key={`${s.id}-${st.t}`}
            className="absolute inset-0"
            style={{ zIndex: st.t }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            /* the old slide stays fully visible until the new one is on top, so the picture never dims */
            exit={{ opacity: 1, transition: { duration: reduce ? 0 : FADE } }}
            transition={{ duration: reduce ? 0 : FADE }}
          >
            <Art s={s} />
            {hasCaption && (
              <div className="absolute inset-x-0 bottom-0 hidden bg-gradient-to-t from-black/75 via-black/30 to-transparent p-8 pb-14 text-white sm:block">
                {withLink(
                  <>
                    {s.title && <h2 className="font-display text-5xl font-bold uppercase">{s.title}</h2>}
                    {s.subtitle && <p className="mt-1 max-w-xl text-base text-white/85">{s.subtitle}</p>}
                  </>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {n > 1 && (
          <div className="absolute inset-0 z-[100] pointer-events-none">
            <button aria-label="Previous slide" onClick={() => step(-1)}
              className="pointer-events-auto absolute left-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center bg-black/40 text-white hover:bg-black/70 sm:left-2">‹</button>
            <button aria-label="Next slide" onClick={() => step(1)}
              className="pointer-events-auto absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center bg-black/40 text-white hover:bg-black/70 sm:right-2">›</button>
            <div className="pointer-events-auto absolute inset-x-0 bottom-2 flex justify-center gap-2 sm:bottom-4">
              {slides.map((x, k) => (
                <button key={x.id} aria-label={`Slide ${k + 1}`}
                  onClick={() => setSt((p) => ({ i: k, t: p.t + 1 }))}
                  className={`h-1.5 shadow transition-all ${k === st.i ? "w-8 bg-[#d4af37]" : "w-4 bg-white/70"}`} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* phone only: caption below the picture, so the picture is never covered */}
      {hasCaption && (
        <div className="border-b border-line bg-surface px-4 py-3 sm:hidden">
          {withLink(
            <>
              {s.title && <h2 className="font-display text-2xl font-bold uppercase leading-tight">{s.title}</h2>}
              {s.subtitle && <p className="mt-0.5 text-sm text-muted">{s.subtitle}</p>}
            </>
          )}
        </div>
      )}
    </section>
  );
}