"use client";
import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

export default function CountUp({ value, label }: { value: number; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [n, setN] = useState(0);

  useEffect(() => {
    if (reduce) { setN(value); return; }
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t: number) => {
        const p = Math.min((t - t0) / 1200, 1);
        setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [value, reduce]);

  return (
    <div ref={ref} className="cw-panel p-5 text-center">
      <p className="font-display text-5xl font-bold"><span className="cw-gold-text">{n}</span></p>
      <p className="mt-1 text-xs font-bold uppercase tracking-widest text-muted">{label}</p>
    </div>
  );
}