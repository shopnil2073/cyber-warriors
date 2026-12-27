"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAuth } from "@/providers";
import Avatar from "../ui/Avatar";

export default function AccountMenu() {
  const { user, profile, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const name = profile?.display_name ?? user?.email ?? "Account";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button" aria-expanded={open} aria-label="Account"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full p-0.5 sm:pr-3"
      >
        <Avatar path={profile?.avatar_path} name={name} size={36} ring />
        <span className="hidden max-w-28 truncate text-sm font-semibold sm:block">{String(name).split(" ")[0]}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="cw-panel absolute right-0 mt-2 w-40 py-1"
          >
            <button
              onClick={async () => { setOpen(false); await signOut(); }}
              className="block w-full px-4 py-2.5 text-left text-sm font-semibold hover:bg-elevated hover:text-gold"
            >
              Sign out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}