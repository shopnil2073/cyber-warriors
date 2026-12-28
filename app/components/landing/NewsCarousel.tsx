"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { fmtDate, storageUrl } from "../../lib/cw/format";

type Item = { slug: string; title: string; summary: string | null; cover_path: string | null; published_at: string | null; category: string | null };

function useVisible() {
  const [v, setV] = useState(5);
  useEffect(() => {
    const calc = () => setV(window.innerWidth < 640 ? 2 : window.innerWidth < 1024 ? 3 : 5);
    calc();
    window.addEventListener("resize", calc);
    return () => window.removeEventListener("resize", calc);
  }, []);
  return v;
}

export default function NewsCarousel({ items }: { items: Item[] }) {
  const reduce = useReducedMotion();
  const visible = useVisible();
  const n = items.length;
  const slides = n > visible;
  const list = slides ? [...items, ...items.slice(0, visible)] : items;
  const [pos, setPos] = useState(0);
  const [jump, setJump] = useState(false); // true = move without animation
  const [paused, setPaused] = useState(false);

  const next = useCallback(() => { setJump(false); setPos((p) => p + 1); }, []);
  const prev = useCallback(() => {
    if (pos === 0) {
      setJump(true);
      setPos(n);
      requestAnimationFrame(() => requestAnimationFrame(() => { setJump(false); setPos(n - 1); }));
    } else {
      setJump(false);
      setPos((p) => p - 1);
    }
  }, [pos, n]);

  useEffect(() => {
    if (!slides || paused) return;
    const t = setInterval(next, 4000);
    return () => clearInterval(t);
  }, [slides, paused, next]);

  useEffect(() => { setPos(0); }, [visible, n]);

  if (!n) return null;

  return (
    <div className="relative" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="overflow-hidden">
        <motion.div
          className="flex"
          style={{ width: `${(list.length * 100) / visible}%` }}
          animate={{ x: slides ? `-${(pos * 100) / list.length}%` : "0%" }}
          transition={{ duration: jump || reduce ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] }}
          onAnimationComplete={() => {
            if (slides && pos >= n) { setJump(true); setPos(pos - n); }
          }}
        >
          {list.map((it, i) => {
            const cover = storageUrl("news", it.cover_path);
            return (
              <div key={`${it.slug}-${i}`} className="p-1.5" style={{ width: `${100 / list.length}%` }}>
                <Link href={`/news/${it.slug}`} className="cw-panel group block h-full overflow-hidden transition hover:-translate-y-0.5">
                  <div className="aspect-[16/10] overflow-hidden bg-current/10">
                    {cover && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={cover} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    )}
                  </div>
                  <div className="space-y-1 p-2.5">
                    <p className="truncate text-[10px] font-bold uppercase tracking-widest text-gold">
                      {[it.category, it.published_at ? fmtDate(it.published_at) : null].filter(Boolean).join(" · ")}
                    </p>
                    <h3 className="line-clamp-2 text-[13px] font-semibold leading-snug group-hover:text-gold">{it.title}</h3>
                  </div>
                </Link>
              </div>
            );
          })}
        </motion.div>
      </div>
      {slides && (
        <>
          <button aria-label="Previous news" onClick={prev}
            className="absolute -left-2 top-[38%] grid h-9 w-9 place-items-center bg-bg/90 text-gold shadow-[inset_0_0_0_1px_var(--gold)] hover:bg-elevated sm:-left-4">‹</button>
          <button aria-label="Next news" onClick={next}
            className="absolute -right-2 top-[38%] grid h-9 w-9 place-items-center bg-bg/90 text-gold shadow-[inset_0_0_0_1px_var(--gold)] hover:bg-elevated sm:-right-4">›</button>
        </>
      )}
    </div>
  );
}