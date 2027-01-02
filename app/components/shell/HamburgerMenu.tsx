"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useAuth } from "@/providers";
import Avatar from "../ui/Avatar";

const ICONS: Record<string, string> = {
  home: "M3 11l9-8 9 8M5 10v10h14V10",
  trophy: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3",
  chart: "M4 20V10M10 20V4M16 20v-8M22 20H2",
  news: "M4 5h13v14H6a2 2 0 0 1-2-2V5zM17 8h3v9a2 2 0 0 1-2 2M7 9h7M7 13h7",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  match: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 8l3 2-1 4h-4l-1-4z",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  dashboard: "M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z",
  check: "M5 12l4 4 10-10",
  pen: "M4 20l4-1 11-11-3-3L5 16zM14 6l3 3",
  chevron: "M9 6l6 6-6 6",
};

function Ico({ name, className = "h-[18px] w-[18px]" }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

function Burger({ open }: { open: boolean }) {
  return (
    <span className="relative block h-[14px] w-6" aria-hidden="true">
      <motion.span className="absolute left-0 top-0 h-0.5 w-6 bg-gold" animate={{ y: open ? 6 : 0, rotate: open ? 45 : 0 }} />
      <motion.span className="absolute right-0 top-[6px] h-0.5 w-4 bg-gold" animate={{ opacity: open ? 0 : 1, x: open ? 8 : 0 }} />
      <motion.span className="absolute left-0 top-[12px] h-0.5 bg-gold" animate={{ y: open ? -6 : 0, rotate: open ? -45 : 0, width: open ? 24 : 18 }} />
    </span>
  );
}

type Item = { label: string; href: string; icon: string };

export default function HamburgerMenu() {
  const { user, profile, access, can } = useAuth();
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; document.removeEventListener("keydown", onKey); };
  }, [open]);

  const explore: Item[] = [
    { label: "Home", href: "/", icon: "home" },
    { label: "Event", href: "/event", icon: "trophy" },
    { label: "Ranking", href: "/ranking", icon: "chart" },
    { label: "News", href: "/news", icon: "news" },
    { label: "Fixtures", href: "/fixtures", icon: "calendar" },
  ];
  const account: Item[] = user
    ? [{ label: "Profile", href: "/profile", icon: "user" }, { label: "My Matches", href: "/my-matches", icon: "match" }]
    : [];
  const admin: Item[] = [];
  if (user && access) {
    admin.push({ label: "Admin Panel", href: "/admin", icon: "dashboard" });
    if (can("tournaments")) admin.push({ label: "Tournaments", href: "/admin/tournaments", icon: "trophy" });
    if (can("results")) admin.push({ label: "Results", href: "/admin/results", icon: "check" });
    if (can("news")) admin.push({ label: "News Management", href: "/admin/news", icon: "pen" });
    if (can("news")) admin.push({ label: "News Analytics", href: "/admin/news/analytics", icon: "chart" });
    if (can("players")) admin.push({ label: "Players", href: "/admin/players", icon: "user" });
    if (can("dashboard")) {
      admin.push({ label: "Home Slides", href: "/admin/slides", icon: "home" });
      admin.push({ label: "Card Studio", href: "/admin/cards", icon: "match" });
      admin.push({ label: "Site Settings", href: "/admin/settings", icon: "dashboard" });
    }
    if (can("admins")) admin.push({ label: "Admins", href: "/admin/admins", icon: "shield" });
  }

  const on = (href: string) =>
    href === "/" ? pathname === "/" : href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(href + "/");
  const dur = reduce ? 0 : 0.3;
  const stage = { hidden: {}, show: { transition: { staggerChildren: reduce ? 0 : 0.07, delayChildren: 0.1 } } };
  const card = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: dur, staggerChildren: reduce ? 0 : 0.04 } } };
  const row = { hidden: { opacity: 0, x: 14 }, show: { opacity: 1, x: 0, transition: { duration: dur } } };

  const close = () => setOpen(false);

  const section = (title: string, items: Item[], badge?: string) =>
    items.length > 0 && (
      <motion.section key={title} variants={card} className="cw-panel overflow-hidden p-2">
        <div className="flex items-center justify-between px-3 pb-2 pt-2">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-muted">
            <span className="h-1.5 w-1.5 bg-gold" />
            {title}
          </p>
          {badge && <span className="text-[10px] font-bold uppercase tracking-wider text-gold shadow-[inset_0_0_0_1px_var(--gold)] px-1.5 py-0.5">{badge}</span>}
        </div>
        <div className="flex flex-col gap-0.5">
          {items.map((l) => {
            const active = on(l.href);
            return (
              <motion.div key={l.href} variants={row} whileTap={{ scale: 0.98 }}>
                <Link
                  href={l.href}
                  onClick={close}
                  className={`group relative flex items-center gap-3 px-3 py-2 text-[15px] font-semibold transition-colors duration-200 ${
                    active ? "bg-gold/10 text-gold" : "hover:bg-elevated"
                  }`}
                >
                  <span
                    className={`absolute left-0 top-1/2 w-[3px] -translate-y-1/2 bg-gold transition-all duration-200 ${
                      active ? "h-6" : "h-0 group-hover:h-5"
                    }`}
                  />
                  <span
                    className={`grid h-9 w-9 shrink-0 place-items-center bg-elevated transition-all duration-200 group-hover:text-gold group-hover:shadow-[0_0_16px_rgba(212,175,55,0.35),inset_0_0_0_1px_var(--gold)] ${
                      active ? "text-gold shadow-[inset_0_0_0_1px_var(--gold)]" : "shadow-[inset_0_0_0_1px_var(--line)]"
                    }`}
                  >
                    <Ico name={l.icon} />
                  </span>
                  <span className="flex-1">{l.label}</span>
                  <Ico name="chevron" className="h-4 w-4 -translate-x-1 text-gold opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
                </Link>
              </motion.div>
            );
          })}
        </div>
      </motion.section>
    );

  const panel = (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70]">
          <motion.div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={close}
          />
          <motion.aside
            className="absolute inset-y-0 right-0 flex w-full flex-col overflow-y-auto bg-bg md:w-[400px] md:border-l md:border-line"
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={{ duration: reduce ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] }}
            role="dialog" aria-modal="true" aria-label="Main menu"
          >
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-56"
              style={{ background: "radial-gradient(60% 70% at 85% 0%, rgba(212,175,55,0.16), transparent 70%)" }}
            />
            <div className="relative flex h-16 shrink-0 items-center justify-between px-5">
              <span className="font-display text-base font-bold uppercase tracking-[0.3em] text-gold">Menu</span>
              <button aria-label="Close menu" onClick={close} className="grid h-10 w-10 place-items-center">
                <Burger open />
              </button>
            </div>

            <motion.div variants={stage} initial="hidden" animate="show" className="relative flex flex-1 flex-col gap-3 px-4 pb-8">
              <motion.div variants={card}>
                {user ? (
                  <Link href="/profile" onClick={close} className="cw-panel group flex items-center gap-3 p-3 transition hover:shadow-[0_0_18px_rgba(212,175,55,0.2)]">
                    <Avatar path={profile?.avatar_path} name={profile?.display_name} size={44} ring />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">{profile?.display_name ?? "My account"}</span>
                      <span className="block text-xs text-muted">{profile?.player_code}</span>
                    </span>
                    <Ico name="chevron" className="h-4 w-4 text-gold transition-transform group-hover:translate-x-1" />
                  </Link>
                ) : (
                  <div className="cw-panel flex gap-3 p-3">
                    <Link href="/sign-in" onClick={close} className="cw-btn-gold flex-1 py-2.5 text-center text-xs font-bold uppercase">Sign in</Link>
                    <Link href="/register" onClick={close} className="cw-btn-ghost flex-1 py-2.5 text-center text-xs font-bold uppercase">Register</Link>
                  </div>
                )}
              </motion.div>

              {section("Explore", explore)}
              {section("My Account", account)}
              {section("Administration", admin, "Admin")}

              <motion.p variants={card} className="mt-auto pt-4 text-center text-[11px] uppercase tracking-[0.25em] text-muted">
                Cyber Warriors Club
              </motion.p>
            </motion.div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      <button
        type="button" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}
        className="grid h-10 w-10 place-items-center rounded-full shadow-[inset_0_0_0_1px_var(--line)] transition hover:shadow-[0_0_14px_rgba(212,175,55,0.3),inset_0_0_0_1px_var(--gold)]"
      >
        <Burger open={false} />
      </button>
      {mounted && createPortal(panel, document.body)}
    </>
  );
}