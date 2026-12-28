"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

/* ----------------------------------------------------------------
   CONTACTS. Add your Discord / GitHub link and handle below and the
   buttons appear automatically (empty ones stay hidden).
---------------------------------------------------------------- */
type Contact = { id: string; label: string; handle: string; href: string; from: string; to: string };
const CONTACTS: Contact[] = [
  { id: "facebook", label: "Facebook", handle: "siamhossainkhan0", href: "https://www.facebook.com/siamhossainkhan0", from: "#1877F2", to: "#0b4fb8" },
  { id: "instagram", label: "Instagram", handle: "@siamhossain004", href: "https://www.instagram.com/siamhossain004", from: "#dd2a7b", to: "#8134af" },
  { id: "whatsapp", label: "WhatsApp", handle: "+880 1794-255504", href: "https://wa.me/8801794255504", from: "#25D366", to: "#128C7E" },
  { id: "email", label: "Email", handle: "shopnilhossainhim@gmail.com", href: "mailto:shopnilhossainhim@gmail.com", from: "#f87171", to: "#dc2626" },
  { id: "wechat", label: "WeChat", handle: "shopnil2073", href: "wechat", from: "#07C160", to: "#05803f" },
  { id: "linkedin", label: "LinkedIn", handle: "Shopnil Hossain Him", href: "https://www.linkedin.com/in/shopnil-hossain-him-22918835a/", from: "#0A66C2", to: "#084a8f" },
  { id: "discord", label: "Discord", handle: "siamhossain2073", href: "discord", from: "#5865F2", to: "#3b46c4" },
  { id: "github", label: "GitHub", handle: "shopnil2073", href: "https://github.com/shopnil2073", from: "#64748b", to: "#1e293b" },
];
const WECHAT_ID = "shopnil2073";
const DISCORD_ID = "siamhossain2073";

const ROLES = ["Web Developer", "CSE Student", "Football Lover", "Book Reader", "Code Enthusiast"];

const ICON: Record<string, React.ReactNode> = {
  facebook: <path fill="currentColor" d="M14 8h3V4h-3a5 5 0 0 0-5 5v2H6v4h3v7h4v-7h3l1-4h-4V9a1 1 0 0 1 1-1z" />,
  instagram: (<><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" /></>),
  whatsapp: (<><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><path fill="currentColor" d="M9 8.5c.3 2.8 2.7 5.2 5.5 5.5l1.2-1.4-2-1-1 .8a4 4 0 0 1-2-2l.8-1-1-2L9 8.5z" /></>),
  email: (<><rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M3.5 7.5L12 13.5l8.5-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>),
  wechat: (<><path d="M9.5 4C5.9 4 3 6.4 3 9.4c0 1.7.9 3.2 2.4 4.2L5 16l2.5-1.3c.6.2 1.3.3 2 .3.2 0 .4 0 .6 0-.1-.4-.1-.7-.1-1.1 0-2.9 2.7-5.2 6-5.2h.4C15.9 6 13 4 9.5 4z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M21 14.3c0-2.3-2.2-4.1-4.9-4.1s-4.9 1.8-4.9 4.1 2.2 4.1 4.9 4.1c.6 0 1.1-.1 1.6-.2L20 19l-.5-1.8c1-.7 1.5-1.8 1.5-2.9z" fill="currentColor" /></>),
  linkedin: (<><rect x="3" y="9" width="4" height="12" fill="currentColor" /><circle cx="5" cy="5" r="2.2" fill="currentColor" /><path fill="currentColor" d="M10 9h4v2c.6-1.2 2-2.2 4-2.2 3 0 4 2 4 5V21h-4v-6c0-1.5-.5-2.5-2-2.5S14 13.5 14 15v6h-4z" /></>),
  discord: <path fill="currentColor" d="M20 5.5A16 16 0 0 0 16 4.2l-.5 1a15 15 0 0 0-7 0l-.5-1A16 16 0 0 0 4 5.5C1.500 9.200.800 12.800 1.100 16.300a16 16 0 0 0 4.900 2.500l1-1.700c-.6-.2-1.100-.5-1.700-.9l.4-.3a11.500 11.500 0 0 0 12.600 0l.4.3c-.5.4-1.100.7-1.700.9l1 1.700a16 16 0 0 0 4.900-2.500c.4-4-.7-7.600-2.900-10.800zM8.700 14.300c-1 0-1.800-.9-1.800-2s.8-2 1.800-2 1.800.9 1.800 2-.8 2-1.800 2zm6.600 0c-1 0-1.800-.9-1.800-2s.8-2 1.800-2 1.800.9 1.800 2-.8 2-1.800 2z" />,
  github: <path fill="currentColor" d="M12 2a10 10 0 0 0-3.200 19.500c.5.1.7-.2.7-.5v-1.800c-2.800.6-3.400-1.300-3.400-1.300-.5-1.200-1.100-1.500-1.100-1.500-.9-.6.1-.6.1-.6 1 .1 1.500 1 1.500 1 .9 1.500 2.300 1.100 2.900.8.1-.7.4-1.100.6-1.300-2.200-.3-4.600-1.100-4.600-5 0-1.100.4-2 1-2.700-.1-.3-.4-1.300.1-2.700 0 0 .8-.3 2.800 1a9.500 9.500 0 0 1 5 0c1.900-1.300 2.800-1 2.800-1 .5 1.400.2 2.400.1 2.700.6.7 1 1.600 1 2.700 0 3.900-2.400 4.700-4.600 5 .4.3.7.900.7 1.800V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z" />,
};

function Ico({ id, size = 26 }: { id: string; size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">{ICON[id]}</svg>;
}

/* ---------------- background ---------------- */
function Aurora() {
  const reduce = useReducedMotion();
  const blobs = [
    { c: "#22d3ee", x: "-12%", y: "-8%", s: 520, d: 18 },
    { c: "#8b5cf6", x: "58%", y: "2%", s: 640, d: 23 },
    { c: "#f472b6", x: "18%", y: "52%", s: 520, d: 27 },
  ];
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {blobs.map((b, i) => (
        <motion.div key={i} className="absolute rounded-full blur-[120px]"
          style={{ left: b.x, top: b.y, width: b.s, height: b.s, background: b.c, opacity: 0.22 }}
          animate={reduce ? undefined : { x: [0, 60, -40, 0], y: [0, -50, 40, 0] }}
          transition={{ duration: b.d, repeat: Infinity, ease: "easeInOut" }} />
      ))}
      <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "radial-gradient(#fff 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
    </div>
  );
}

function Rotator() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % ROLES.length), 2200);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="relative inline-block h-[1.45em] overflow-hidden align-bottom">
      <AnimatePresence mode="wait">
        <motion.span key={i} initial={{ y: "100%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-100%", opacity: 0 }}
          transition={{ duration: 0.35 }}
          className="inline-block bg-gradient-to-r from-cyan-300 via-violet-300 to-pink-300 bg-clip-text font-bold text-transparent">
          {ROLES[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function Heading({ kicker, title }: { kicker: string; title: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-8">
      <p className="text-xs font-bold uppercase tracking-[0.4em] text-cyan-300">{kicker}</p>
      <h2 className="font-display mt-1 text-4xl font-bold uppercase tracking-wide text-white sm:text-5xl">{title}</h2>
      <div className="mt-3 h-1 w-24 rounded-full bg-gradient-to-r from-cyan-300 via-violet-400 to-pink-400" />
    </motion.div>
  );
}

const glass = "rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur";

/* ---------------- contact button ---------------- */
function ContactButton({ c, i, onWeChat, onDiscord }: { c: Contact; i: number; onWeChat: () => void; onDiscord: () => void }) {
  const grad = c.id === "instagram" ? "linear-gradient(45deg,#f58529,#dd2a7b 50%,#8134af)" : `linear-gradient(135deg, ${c.from}, ${c.to})`;
  const cls = "group relative flex w-full items-center gap-4 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 text-left backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-[var(--b)] hover:shadow-[0_14px_40px_-12px_var(--b)]";
  const style = { "--b": c.from } as React.CSSProperties;
  const body = (
    <>
      <span className="absolute inset-0 -translate-x-full skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
      <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-white shadow-lg transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" style={{ background: grad }}>
        <Ico id={c.id} />
      </span>
      <span className="relative min-w-0 flex-1">
        <span className="block text-sm font-bold uppercase tracking-widest text-white">{c.label}</span>
        <span className="block truncate text-xs text-slate-400">{c.handle}</span>
      </span>
      <span className="relative text-lg text-slate-500 transition-all duration-300 group-hover:translate-x-1 group-hover:text-white">→</span>
    </>
  );
  return (
    <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06, duration: 0.4 }}>
      {c.href === "wechat" ? (
        <button type="button" onClick={onWeChat} className={cls} style={style}>{body}</button>
      ) : c.href === "discord" ? (
        <button type="button" onClick={onDiscord} className={cls} style={style}>{body}</button>
      ) : (
        <a href={c.href} target={c.href.startsWith("mailto:") ? undefined : "_blank"} rel="noopener noreferrer" className={cls} style={style}>{body}</a>
      )}
    </motion.div>
  );
}

/* ---------------- page ---------------- */
const JOURNEY = [
  { t: "Ideal School and College", s: "School years in Dhaka", tag: "School" },
  { t: "BAF Shaheen College", s: "College years in Dhaka", tag: "College" },
  { t: "Ocean University of China", s: "B.Sc. in Computer Science and Engineering", tag: "University · Present" },
];

const INTERESTS = [
  { t: "Coding", d: "I love building things with code, especially for the web.", i: <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" /> },
  { t: "Reading", d: "Books are my quiet place, and I read whenever I can.", i: <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5zM8 7h7M8 11h7" /> },
  { t: "Football", d: "Playing football is how I recharge.", i: <><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" /><path fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" d="M12 8l3 2.200-1.100 3.600h-3.800L9 10.200 12 8zM12 3v5M20.500 9.500L15 10.200M17.500 19L14 13.800M6.500 19L10 13.800M3.500 9.500L9 10.200" /></> },
];

const FACTS: [string, string][] = [
  ["From", "Tangail, Bangladesh"],
  ["Grew up and studied in", "Dhaka"],
  ["Now living in", "China"],
  ["Studying", "B.Sc. in CSE, Ocean University of China"],
  ["Loves", "Coding · Books · Football"],
];

export default function CreatorPage() {
  const reduce = useReducedMotion();
  const [toast, setToast] = useState("");

  async function weChat() {
    try { await navigator.clipboard.writeText(WECHAT_ID); } catch { /* ignore */ }
    setToast(`WeChat ID copied: ${WECHAT_ID}. Open WeChat → Add Contacts and paste it.`);
    setTimeout(() => setToast(""), 6000);
    if (/Android|iPhone|iPad/i.test(navigator.userAgent)) window.location.href = "weixin://";
  }

  async function discord() {
    try { await navigator.clipboard.writeText(DISCORD_ID); } catch { /* ignore */ }
    setToast(`Discord username copied: ${DISCORD_ID}. Open Discord → Add Friend and paste it.`);
    setTimeout(() => setToast(""), 6000);
  }

  const contacts = CONTACTS.filter((c) => c.href);

  return (
    <div className="relative isolate overflow-hidden bg-[#060913] text-slate-300">
      <Aurora />
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-14 sm:pt-20">
        {/* HERO */}
        <section className="grid items-center gap-12 md:grid-cols-[1fr_auto]">
          <div>
            <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-cyan-300/10 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.3em] text-cyan-200">
              <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-300" /> Hello, I&apos;m
            </motion.p>
            <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.5 }}
              className="font-display mt-5 text-6xl font-bold uppercase leading-[0.9] text-white sm:text-8xl">
              Siam<br />
              <span className="bg-gradient-to-r from-cyan-300 via-violet-300 to-pink-300 bg-clip-text text-transparent">Hossain</span>
            </motion.h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mt-5 text-2xl text-slate-200 sm:text-3xl">
              <Rotator />
            </motion.p>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="mt-5 max-w-xl text-base leading-relaxed text-slate-400">
              From Tangail, Bangladesh. Studying Computer Science and Engineering at Ocean University of China, and building websites every day.
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mt-8 flex flex-wrap gap-3">
              <a href="#contact" className="rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 px-7 py-3 text-sm font-bold uppercase tracking-widest text-white shadow-[0_10px_40px_-10px_#8b5cf6] transition hover:-translate-y-0.5">Say hello</a>
              <a href="https://gtawiki.xyz/" target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/20 px-7 py-3 text-sm font-bold uppercase tracking-widest text-white transition hover:-translate-y-0.5 hover:border-pink-300 hover:text-pink-200">Visit GTA Wiki</a>
            </motion.div>
          </div>

          {/* photo frame */}
          <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2, duration: 0.6 }} className="mx-auto">
            <motion.div animate={reduce ? undefined : { y: [0, -12, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              className="relative h-[400px] w-[310px] sm:h-[470px] sm:w-[360px]">
              <div className="absolute inset-0 overflow-hidden rounded-[2.4rem]">
                <div className="absolute left-1/2 top-1/2 h-[170%] w-[170%] -translate-x-1/2 -translate-y-1/2">
                  <motion.div className="h-full w-full" animate={reduce ? undefined : { rotate: 360 }} transition={{ duration: 9, repeat: Infinity, ease: "linear" }}
                    style={{ background: "conic-gradient(from 0deg, #22d3ee, #8b5cf6, #f472b6, #22d3ee)" }} />
                </div>
              </div>
              <div className="absolute inset-[4px] overflow-hidden rounded-[2.2rem] bg-[#060913]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/creator/siam.jpg" alt="Siam Hossain" className="h-full w-full object-cover object-[50%_28%]" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#060913]/70 via-transparent to-transparent" />
              </div>
              {(["left-3 top-3 border-l-2 border-t-2", "right-3 top-3 border-r-2 border-t-2", "bottom-3 left-3 border-b-2 border-l-2", "bottom-3 right-3 border-b-2 border-r-2"]).map((c) => (
                <span key={c} className={`absolute h-7 w-7 border-cyan-300/80 ${c}`} />
              ))}
              <motion.div animate={reduce ? undefined : { y: [0, 8, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -left-4 top-12 rounded-2xl border border-white/15 bg-[#0c1224]/90 px-4 py-2 text-xs font-bold uppercase tracking-widest text-cyan-200 shadow-xl backdrop-blur sm:-left-10">
                B.Sc. CSE · OUC
              </motion.div>
              <motion.div animate={reduce ? undefined : { y: [0, -8, 0] }} transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -right-4 bottom-16 rounded-2xl border border-white/15 bg-[#0c1224]/90 px-4 py-2 text-xs font-bold uppercase tracking-widest text-pink-200 shadow-xl backdrop-blur sm:-right-10">
                Tangail, Bangladesh
              </motion.div>
            </motion.div>
          </motion.div>
        </section>

        {/* ABOUT */}
        <section className="mt-28">
          <Heading kicker="About me" title="Who I am" />
          <div className="grid gap-6 md:grid-cols-[1.4fr_1fr]">
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className={`${glass} space-y-4 p-7 text-base leading-relaxed`}>
              <p>
                Hi, I&apos;m <b className="text-white">Siam Hossain</b>. I come from <b className="text-white">Tangail, Bangladesh</b>, and I have been living and studying in <b className="text-white">Dhaka</b> since I was a child.
              </p>
              <p>
                Today I live in <b className="text-white">China</b>, where I am studying for a Bachelor&apos;s degree in <b className="text-white">Computer Science and Engineering</b> at <b className="text-white">Ocean University of China</b>.
              </p>
              <p>
                I love coding, reading books and playing football. I spend most of my time on web development, and I am always building something new.
              </p>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.1 }} className={`${glass} divide-y divide-white/10 p-2`}>
              {FACTS.map(([k, v]) => (
                <div key={k} className="px-5 py-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-cyan-300">{k}</p>
                  <p className="mt-0.5 text-sm text-slate-200">{v}</p>
                </div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* JOURNEY */}
        <section className="mt-28">
          <Heading kicker="My journey" title="Where I studied" />
          <div className="relative ml-3 border-l-2 border-gradient pl-8 sm:ml-6" style={{ borderImage: "linear-gradient(#22d3ee, #8b5cf6, #f472b6) 1" }}>
            {JOURNEY.map((j, i) => (
              <motion.div key={j.t} initial={{ opacity: 0, x: -24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }} className="relative pb-10 last:pb-0">
                <span className="absolute -left-[42px] top-1.5 grid h-5 w-5 place-items-center rounded-full bg-[#060913] ring-2 ring-violet-400">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-300" />
                </span>
                <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-pink-300">{j.tag}</p>
                <h3 className="font-display mt-1 text-2xl font-bold uppercase tracking-wide text-white sm:text-3xl">{j.t}</h3>
                <p className="mt-1 text-sm text-slate-400">{j.s}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* INTERESTS */}
        <section className="mt-28">
          <Heading kicker="What I love" title="Passions" />
          <div className="grid gap-5 sm:grid-cols-3">
            {INTERESTS.map((x, i) => (
              <motion.div key={x.t} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                className={`${glass} group p-6 transition hover:-translate-y-1 hover:border-violet-300/50`}>
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-cyan-400 to-violet-500 text-white transition group-hover:rotate-6 group-hover:scale-110">
                  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">{x.i}</svg>
                </span>
                <h3 className="font-display mt-4 text-2xl font-bold uppercase tracking-wide text-white">{x.t}</h3>
                <p className="mt-1 text-sm text-slate-400">{x.d}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* PROJECTS */}
        <section className="mt-28">
          <Heading kicker="What I build" title="Projects" />
          <div className="grid gap-5 md:grid-cols-2">
            <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className={`${glass} flex flex-col p-7`}>
              <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-cyan-300">Esports platform</p>
              <h3 className="font-display mt-1 text-3xl font-bold uppercase text-white">Cyber Warriors Club</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-400">The website you came from: tournaments, fixtures, rankings, results and news for the club&apos;s eFootball community.</p>
              <Link href="/" className="mt-5 self-start rounded-full border border-white/20 px-6 py-2.5 text-xs font-bold uppercase tracking-widest text-white transition hover:border-cyan-300 hover:text-cyan-200">Open the site</Link>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.1 }}
              className="relative flex flex-col overflow-hidden rounded-3xl border border-pink-300/30 bg-gradient-to-br from-pink-500/15 via-violet-500/10 to-transparent p-7 backdrop-blur">
              <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-pink-300">Running project</p>
              <h3 className="font-display mt-1 text-3xl font-bold uppercase text-white">GTA Wiki</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-300">A GTA 6 wiki with guides and reference content, built and updated by me.</p>
              <a href="https://gtawiki.xyz/" target="_blank" rel="noopener noreferrer"
                className="group relative mt-5 inline-flex items-center gap-2 self-start overflow-hidden rounded-full bg-gradient-to-r from-pink-500 to-violet-500 px-7 py-3 text-xs font-bold uppercase tracking-widest text-white shadow-[0_10px_40px_-10px_#ec4899] transition hover:-translate-y-0.5">
                <span className="absolute inset-0 -translate-x-full skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                <span className="relative">Visit gtawiki.xyz</span><span className="relative transition group-hover:translate-x-1">↗</span>
              </a>
            </motion.div>
          </div>
        </section>

        {/* CONTACT */}
        <section id="contact" className="mt-28 scroll-mt-24">
          <Heading kicker="Get in touch" title="Contact me" />
          <p className="-mt-3 mb-8 max-w-xl text-sm text-slate-400">Choose whichever app you like. I reply on all of them.</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {contacts.map((c, i) => <ContactButton key={c.id} c={c} i={i} onWeChat={weChat} onDiscord={discord} />)}
          </div>
        </section>

        <div className="mt-20 text-center">
          <Link href="/" className="text-xs font-bold uppercase tracking-[0.3em] text-slate-500 transition hover:text-cyan-300">← Back to Cyber Warriors Club</Link>
        </div>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
            className="fixed inset-x-4 bottom-28 z-50 mx-auto max-w-md rounded-2xl border border-emerald-300/40 bg-[#0c1a16]/95 px-5 py-3 text-center text-sm font-semibold text-emerald-200 shadow-2xl backdrop-blur">
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}