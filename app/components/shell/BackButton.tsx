"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export default function BackButton() {
  const pathname = usePathname();
  const router = useRouter();
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const steps = useRef(0); // pages visited in this tab

  useEffect(() => setMounted(true), []);
  useEffect(() => { steps.current += 1; }, [pathname]);

  function back() {
    // one step back; if the page was opened directly, go to the home page instead
    if (steps.current > 1) router.back();
    else router.push("/");
  }

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {pathname !== "/" && (
        <motion.button
          key="back" type="button" aria-label="Go back" onClick={back}
          initial={{ x: -90, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -90, opacity: 0 }}
          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 280, damping: 22 }}
          whileHover={reduce ? undefined : { scale: 1.06 }} whileTap={{ scale: 0.9 }}
          className="group fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom))] left-3 z-40 flex h-12 items-center gap-2 rounded-full bg-bg/85 px-3.5 text-gold shadow-[0_10px_30px_rgba(0,0,0,0.45),inset_0_0_0_1.5px_var(--gold)] backdrop-blur-md sm:left-5 sm:px-5"
        >
          {!reduce && (
            <motion.span aria-hidden="true" className="absolute inset-0 rounded-full shadow-[0_0_0_2px_var(--gold)]"
              animate={{ opacity: [0.5, 0, 0.5], scale: [1, 1.3, 1] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: "easeOut" }} />
          )}
          <span className="absolute inset-0 overflow-hidden rounded-full">
            <span className="absolute inset-0 -translate-x-full skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
          </span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"
            className="relative h-5 w-5 transition-transform duration-300 group-hover:-translate-x-1" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
          <span className="relative hidden text-xs font-bold uppercase tracking-[0.2em] sm:inline">Back</span>
        </motion.button>
      )}
    </AnimatePresence>,
    document.body
  );
}