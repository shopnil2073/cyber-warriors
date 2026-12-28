"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { storageUrl } from "../../lib/cw/format";
import Logo from "../ui/Logo";

type Slide = { id: string; image_path: string; title: string | null; subtitle: string | null; link_url: string | null };

export default function HeroSlider({ slides }: { slides: Slide[] }) {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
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

  const s = slides[i];
  const url = storageUrl("hero", s.image_path);
  const caption = (
    <>
      {s.title && <h2 className="font-display text-3xl font-bold uppercase sm:text-5xl">{s.title}</h2>}
      {s.subtitle && <p className="mt-1 max-w-xl text-sm text-white/80 sm:text-base">{s.subtitle}</p>}
    </>
  );

  return (
    <section
      className="relative mx-auto mt-4 h-[46vh] min-h-[300px] max-h-[540px] max-w-6xl overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <AnimatePresence initial={false}>
        <motion.div
          key={s.id}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.9 }}
        >
          {url && (
            <motion.img
              src={url}
              alt={s.title ?? ""}
              className="h-full w-full object-cover"
              initial={{ scale: 1 }}
              animate={{ scale: reduce ? 1 : 1.06 }}
              transition={{ duration: 8, ease: "linear" }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 pb-12 text-white sm:p-8 sm:pb-14">
            {s.link_url ? (
              s.link_url.startsWith("/") ? <Link href={s.link_url}>{caption}</Link> : <a href={s.link_url} target="_blank" rel="noreferrer">{caption}</a>
            ) : caption}
          </div>
        </motion.div>
      </AnimatePresence>

      {n > 1 && (
        <>
          <button aria-label="Previous slide" onClick={() => setI((i - 1 + n) % n)}
            className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 px-3 py-2 text-white hover:bg-black/70">‹</button>
          <button aria-label="Next slide" onClick={() => setI((i + 1) % n)}
            className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 px-3 py-2 text-white hover:bg-black/70">›</button>
          <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2">
            {slides.map((x, k) => (
              <button key={x.id} aria-label={`Slide ${k + 1}`} onClick={() => setI(k)}
                className={`h-1.5 transition-all ${k === i ? "w-8 bg-[#d4af37]" : "w-4 bg-white/50"}`} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}