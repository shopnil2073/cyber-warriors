"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAuth } from "../../providers";
import { EyeIcon } from "./ViewBadge";

const refHost = () => {
  try { return document.referrer ? new URL(document.referrer).hostname : ""; } catch { return ""; }
};

// shows the view count and (on the article page) reports one real view
export default function ViewCount({ id, initial, track = false }: { id: string; initial: number; track?: boolean }) {
  const { can, loading } = useAuth();
  const [views, setViews] = useState(initial);

  useEffect(() => {
    if (!track || loading) return;
    if (can("news")) return; // admins previewing their own posts are not counted
    let done = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const fire = async () => {
      if (done) return;
      done = true;
      try {
        const r = await fetch("/api/news/view", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ id, ref: refHost() }), keepalive: true,
        });
        const d = await r.json();
        if (typeof d?.views === "number" && d.views > 0) setViews(d.views);
      } catch { /* ignore */ }
    };
    const arm = () => { timer = setTimeout(fire, 1500); };
    const onVis = () => { if (document.visibilityState === "visible" && !timer) arm(); };
    if (document.visibilityState === "visible") arm();
    else document.addEventListener("visibilitychange", onVis);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", onVis); };
  }, [track, loading, id]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted" title="Views">
      <EyeIcon className="h-[18px] w-[18px] text-gold" />
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={views} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }} transition={{ duration: 0.25 }}>
          {views.toLocaleString("en-US")}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}