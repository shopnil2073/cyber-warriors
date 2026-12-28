"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { useAuth } from "../../providers";
import { SectionTitle } from "../../components/ui/Section";

const Loading = () => <p className="text-sm text-muted">Loading...</p>;
const Potm = dynamic(() => import("../../components/admin/cards/PotmCard"), { ssr: false, loading: Loading });
const WinStat = dynamic(() => import("../../components/admin/cards/WinStatCard"), { ssr: false, loading: Loading });
const Birthday = dynamic(() => import("../../components/admin/cards/BirthdayCard"), { ssr: false, loading: Loading });
const Farewell = dynamic(() => import("../../components/admin/cards/FarewellCard"), { ssr: false, loading: Loading });
const Achievement = dynamic(() => import("../../components/admin/cards/AchievementCard"), { ssr: false, loading: Loading });
const Motm = dynamic(() => import("../../components/admin/cards/MotmMatchCard"), { ssr: false, loading: Loading });
const MatchResult = dynamic(() => import("../../components/admin/cards/MatchResultCard"), { ssr: false, loading: Loading });
const Bracket = dynamic(() => import("../../components/admin/cards/BracketCard"), { ssr: false, loading: Loading });
const Banner = dynamic(() => import("../../components/admin/cards/BannerCard"), { ssr: false, loading: Loading });
const Poster = dynamic(() => import("../../components/admin/cards/PosterCard"), { ssr: false, loading: Loading });

const GROUPS = [
  {
    id: "players", title: "Player cards", desc: "Awards, milestones, farewells",
    items: [
      { id: "potm", label: "Player of the Month", el: <Potm /> },
      { id: "winstat", label: "Win Stat", el: <WinStat /> },
      { id: "birthday", label: "Birthday", el: <Birthday /> },
      { id: "farewell", label: "Farewell", el: <Farewell /> },
      { id: "achievement", label: "Achievement", el: <Achievement /> },
    ],
  },
  {
    id: "matches", title: "Match & tournament", desc: "Results, Man of the Match, brackets",
    items: [
      { id: "result", label: "Match result", el: <MatchResult /> },
      { id: "motm", label: "Man of the Match", el: <Motm /> },
      { id: "bracket", label: "Bracket", el: <Bracket /> },
    ],
  },
  {
    id: "promo", title: "Promotion", desc: "Banners and posters",
    items: [
      { id: "banner", label: "Banner", el: <Banner /> },
      { id: "poster", label: "Poster", el: <Poster /> },
    ],
  },
];

export default function AdminCards() {
  const { can, loading } = useAuth();
  const [gid, setGid] = useState("players");
  const [tab, setTab] = useState<Record<string, string>>({});
  if (loading) return null;
  if (!can("dashboard")) return <p className="text-sm text-muted">You do not have access to the card studio.</p>;

  const g = GROUPS.find((x) => x.id === gid)!;
  const cur = g.items.find((i) => i.id === tab[gid]) ?? g.items[0];

  return (
    <div className="space-y-5">
      <SectionTitle title="Card Studio" />
      <div className="grid gap-3 sm:grid-cols-3">
        {GROUPS.map((x) => (
          <button key={x.id} onClick={() => setGid(x.id)}
            className={`cw-panel p-4 text-left transition ${gid === x.id ? "shadow-[inset_0_0_0_2px_var(--gold)]" : "opacity-80 hover:opacity-100"}`}>
            <p className={`font-display text-xl font-bold uppercase ${gid === x.id ? "text-gold" : ""}`}>{x.title}</p>
            <p className="text-xs text-muted">{x.desc} · {x.items.length} cards</p>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {g.items.map((i) => (
          <button key={i.id} onClick={() => setTab((t) => ({ ...t, [gid]: i.id }))}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider ${cur.id === i.id ? "cw-btn-gold" : "cw-btn-ghost"}`}>
            {i.label}
          </button>
        ))}
      </div>
      <div key={cur.id}>{cur.el}</div>
    </div>
  );
}