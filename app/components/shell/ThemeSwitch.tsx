"use client";

import React from "react";
import { AnimatePresence, motion } from "motion/react";
import { useTheme } from "@/providers";
import { IconMoon, IconStar } from "./Icons";

export default function ThemeSwitch() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      aria-label="Toggle dark and light theme"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        document.documentElement.style.setProperty("--vt-x", `${r.left + r.width / 2}px`);
        document.documentElement.style.setProperty("--vt-y", `${r.top + r.height / 2}px`);
        toggleTheme();
      }}
      className="grid h-9 w-9 place-items-center rounded-full text-gold shadow-[inset_0_0_0_1px_var(--line)] transition hover:shadow-[inset_0_0_0_1px_var(--gold)]"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={theme}
          initial={{ rotate: -90, scale: 0.5, opacity: 0 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          exit={{ rotate: 90, scale: 0.5, opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {theme === "dark" ? <IconMoon /> : <IconStar />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}