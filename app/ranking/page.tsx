import React from "react";
import Link from "next/link";
import { supabasePublic } from "../lib/cw/public";
import { cleanSearch } from "../lib/cw/format";
import Avatar from "../components/ui/Avatar";
import { EmptyState, SectionTitle } from "../components/ui/Section";

export const metadata = { title: "Ranking · Cyber Warriors Club" };

const TABS = [
  { id: "rating", label: "Rating", col: "rank_rating" },
  { id: "wins", label: "Wins", col: "rank_wins" },
  { id: "goals", label: "Goals", col: "rank_goals" },
  { id: "motm", label: "MOTM", col: "rank_motm" },
  { id: "winrate", label: "Win %", col: "rank_win_rate" },
];

export default async function RankingPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  const sp = await searchParams;
  const tab = TABS.find((t) => t.id === sp.tab) ?? TABS[0];
  const term = cleanSearch(sp.q);

  const sb = supabasePublic();
  let q = sb.from("ranking_view").select("*").gt("matches", 0).order(tab.col).limit(100);
  if (term) q = q.ilike("display_name", `%${term}%`);
  const { data } = await q;
  const rows = (data ?? []) as any[];

  const hl = (id: string) => (tab.id === id ? "font-bold text-gold" : "");
  const medal = (r: number) => (r === 1 ? "text-[#d4af37]" : r === 2 ? "text-slate-400" : r === 3 ? "text-amber-700" : "text-muted");

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <SectionTitle title="Ranking" />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <Link key={t.id} href={`/ranking?tab=${t.id}${term ? `&q=${encodeURIComponent(term)}` : ""}`}
              className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider ${t.id === tab.id ? "cw-btn-gold" : "cw-btn-ghost"}`}>
              {t.label}
            </Link>
          ))}
        </div>
        <form className="flex gap-2">
          <input type="hidden" name="tab" value={tab.id} />
          <input name="q" defaultValue={term} placeholder="Search player"
            className="h-10 w-44 bg-elevated px-3 text-sm text-ink shadow-[inset_0_0_0_1px_var(--line)] outline-none" />
          <button type="submit" className="cw-btn-ghost h-10 px-4 text-xs font-bold uppercase">Search</button>
        </form>
      </div>

      {rows.length === 0 ? (
        <EmptyState text={term ? "No player matches your search." : "Players appear here after their first approved result."} />
      ) : (
        <div className="cw-panel overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-current/10 text-left text-[11px] uppercase tracking-wider text-muted">
                <th className="px-3 py-3">#</th>
                <th className="px-3 py-3">Player</th>
                <th className={`px-3 py-3 text-right ${hl("rating")}`}>Rating</th>
                <th className={`px-3 py-3 text-right ${hl("wins")}`}>W</th>
                <th className="hidden px-3 py-3 text-right sm:table-cell">D</th>
                <th className="hidden px-3 py-3 text-right sm:table-cell">L</th>
                <th className={`px-3 py-3 text-right ${hl("winrate")}`}>Win %</th>
                <th className={`px-3 py-3 text-right ${hl("goals")}`}>Goals</th>
                <th className="hidden px-3 py-3 text-right md:table-cell">GD</th>
                <th className={`px-3 py-3 text-right ${hl("motm")}`}>MOTM</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const rank = Number(p[tab.col]);
                return (
                  <tr key={p.player_id} className="border-b border-current/5 hover:bg-current/5">
                    <td className={`px-3 py-2.5 font-display text-lg font-bold ${medal(rank)}`}>{rank}</td>
                    <td className="px-3 py-2.5">
                      <Link href={`/players/${p.player_code}`} className="flex items-center gap-2.5">
                        <Avatar path={p.avatar_path} name={p.display_name} size={32} ring={rank === 1} />
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{p.display_name}</span>
                          <span className="block text-[11px] text-muted">{p.player_code}</span>
                        </span>
                      </Link>
                    </td>
                    <td className={`px-3 py-2.5 text-right ${hl("rating")}`}>{Math.round(Number(p.rating))}</td>
                    <td className={`px-3 py-2.5 text-right ${hl("wins")}`}>{p.wins}</td>
                    <td className="hidden px-3 py-2.5 text-right sm:table-cell">{p.draws}</td>
                    <td className="hidden px-3 py-2.5 text-right sm:table-cell">{p.losses}</td>
                    <td className={`px-3 py-2.5 text-right ${hl("winrate")}`}>{Number(p.win_rate).toFixed(0)}%</td>
                    <td className={`px-3 py-2.5 text-right ${hl("goals")}`}>{p.goals}</td>
                    <td className="hidden px-3 py-2.5 text-right md:table-cell">{p.goal_difference > 0 ? `+${p.goal_difference}` : p.goal_difference}</td>
                    <td className={`px-3 py-2.5 text-right ${hl("motm")}`}>{p.motm}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}