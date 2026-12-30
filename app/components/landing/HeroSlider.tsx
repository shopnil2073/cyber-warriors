"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { storageUrl } from "../../lib/cw/format";
import Logo from "../ui/Logo";

type Slide = { id: string; image_path: string; title: string | null; subtitle: string | null; link_url: string | null };

function useWide() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide;
}

export default function HeroSlider({ slides }: { slides: Slide[] }) {
  const reduce = useReducedMotion();
  const wide = useWide();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const n = slides.length;

  useEffect(() => {
    if (n < 2 || paused) return;
    const t = setInterval(() => setI((v) => (v + 1) % n), 6000);
    return () => clearInterval(t);
  }, [n, paused]);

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

  const go = (d: number) => setI((v) => (v + d + n) % n);
  const s = slides[i];
  const url = storageUrl("hero", s.image_path);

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
        if (Math.abs(dx) > 45) go(dx < 0 ? 1 : -1);
      }}
    >
      {/* phone: full image in a 16:9 box · desktop: tall cropped banner */}
      <div className="relative aspect-[16/9] overflow-hidden bg-black sm:aspect-auto sm:h-[46vh] sm:max-h-[540px] sm:min-h-[300px]">
        <AnimatePresence initial={false}>
          <motion.div
            key={s.id}
            className="absolute inset-0"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.9 }}
          >
            {url && (
              <>
                {/* blurred copy fills the sides on phones */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl sm:hidden" />
                <motion.img
                  src={url} alt={s.title ?? ""}
                  className="absolute inset-0 h-full w-full object-contain sm:object-cover"
                  initial={{ scale: 1 }}
                  animate={{ scale: wide && !reduce ? 1.06 : 1 }}
                  transition={{ duration: 8, ease: "linear" }}
                />
              </>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
            {(s.title || s.subtitle) && (
              <div className="absolute inset-x-0 bottom-0 px-3 pb-6 pt-8 text-white sm:p-8 sm:pb-14">
                {withLink(
                  <>
                    {s.title && <h2 className="font-display text-lg font-bold uppercase leading-tight drop-shadow sm:text-5xl">{s.title}</h2>}
                    {s.subtitle && <p className="mt-0.5 line-clamp-2 max-w-xl text-[11px] leading-snug text-white/90 drop-shadow sm:mt-1 sm:line-clamp-none sm:text-base sm:text-white/80">{s.subtitle}</p>}
                  </>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {n > 1 && (
          <>
            <button aria-label="Previous slide" onClick={() => go(-1)}
              className="absolute left-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center bg-black/50 text-white hover:bg-black/70 sm:left-2 sm:h-9 sm:w-9">‹</button>
            <button aria-label="Next slide" onClick={() => go(1)}
              className="absolute right-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center bg-black/50 text-white hover:bg-black/70 sm:right-2 sm:h-9 sm:w-9">›</button>
            <div className="absolute inset-x-0 bottom-2 flex justify-center gap-2 sm:bottom-4">
              {slides.map((x, k) => (
                <button key={x.id} aria-label={`Slide ${k + 1}`} onClick={() => setI(k)}
                  className={`h-1.5 transition-all ${k === i ? "w-8 bg-[#d4af37]" : "w-4 bg-white/50"}`} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}