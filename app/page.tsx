import React from "react";
import Link from "next/link";
import { supabasePublic } from "./lib/cw/public";
import HeroSlider from "./components/landing/HeroSlider";
import NewsCarousel from "./components/landing/NewsCarousel";
import CountUp from "./components/landing/CountUp";
import MatchCard from "./components/matches/MatchCard";
import Avatar from "./components/ui/Avatar";
import { EmptyState, SectionTitle } from "./components/ui/Section";

export const revalidate = 60;

export default async function HomePage() {
  const sb = supabasePublic();
  const [slides, news, top, scorers, upcoming, players, tournaments, played] = await Promise.all([
    sb.from("hero_slides").select("id,image_path,mobile_image_path,title,subtitle,link_url").eq("is_enabled", true).order("sort_order").order("created_at"),
    sb.from("news_articles").select("slug,title,summary,cover_path,published_at,news_categories(name)")
      .in("status", ["published", "scheduled"]).order("published_at", { ascending: false, nullsFirst: false }).limit(12),
    sb.from("ranking_view").select("*").gt("matches", 0).order("rank_rating").limit(10),
    sb.from("ranking_view").select("*").gt("goals", 0).order("rank_goals").limit(5),
    sb.from("fixtures_view").select("*").in("status", ["scheduled", "live"]).not("scheduled_at", "is", null)
      .order("scheduled_at").limit(6),
    sb.from("ranking_view").select("player_id", { count: "exact", head: true }),
    sb.from("tournaments").select("id", { count: "exact", head: true }).neq("status", "archived"),
    sb.from("fixtures_view").select("match_id", { count: "exact", head: true }).eq("status", "completed"),
  ]);

  const newsItems = (news.data ?? []).map((a: any) => ({
    slug: a.slug, title: a.title, summary: a.summary, cover_path: a.cover_path, published_at: a.published_at,
    category: Array.isArray(a.news_categories) ? a.news_categories[0]?.name ?? null : a.news_categories?.name ?? null,
  }));
  const ranked = top.data ?? [];
  const podium = ranked.slice(0, 3);
  const rest = ranked.slice(3);
  // desktop order: 2nd, 1st, 3rd
  const podiumOrder = [1, 0, 2].filter((k) => podium[k]);

  return (
    <div className="space-y-12 pb-12">
      <HeroSlider slides={slides.data ?? []} />

      <div className="mx-auto grid max-w-6xl grid-cols-3 gap-3 px-4">
        <CountUp value={players.count ?? 0} label="Players" />
        <CountUp value={tournaments.count ?? 0} label="Tournaments" />
        <CountUp value={played.count ?? 0} label="Matches played" />
      </div>

      {newsItems.length > 0 && (
        <section className="mx-auto max-w-6xl px-4">
          <SectionTitle title="HQ News" href="/news" />
          <NewsCarousel items={newsItems} />
        </section>
      )}

      <section className="mx-auto max-w-6xl px-4">
        <SectionTitle title="Top Players" href="/ranking" cta="Full ranking" />
        {podium.length === 0 ? (
          <EmptyState text="Rankings appear after the first approved match result." />
        ) : (
          <>
            <div className="grid gap-3 md:grid-cols-3 md:items-end">
              {podiumOrder.map((k) => {
                const p: any = podium[k];
                const first = k === 0;
                return (
                  <Link key={p.player_id} href={`/players/${p.player_code}`}
                    className={`cw-panel flex flex-col items-center gap-2 p-5 text-center transition hover:-translate-y-0.5 ${first ? "md:py-9" : ""}`}>
                    <span className={`font-display text-sm font-bold uppercase tracking-widest ${first ? "text-gold" : "text-muted"}`}>#{k + 1}</span>
                    <Avatar path={p.avatar_path} name={p.display_name} size={first ? 88 : 68} ring={first} />
                    <p className="font-display text-xl font-bold uppercase">{p.display_name}</p>
                    <p className="font-display text-4xl font-bold"><span className="cw-gold-text">{Math.round(Number(p.rating))}</span></p>
                    <p className="text-xs text-muted">{p.wins}W {p.draws}D {p.losses}L · {Number(p.win_rate).toFixed(0)}% win</p>
                  </Link>
                );
              })}
            </div>
            {rest.length > 0 && (
              <div className="cw-panel mt-3 divide-y divide-current/10">
                {rest.map((p: any, k: number) => (
                  <Link key={p.player_id} href={`/players/${p.player_code}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-current/5">
                    <span className="w-6 text-center text-sm font-bold text-muted">{k + 4}</span>
                    <Avatar path={p.avatar_path} name={p.display_name} size={32} />
                    <span className="flex-1 truncate text-sm font-medium">{p.display_name}</span>
                    <span className="font-display text-lg font-bold text-gold">{Math.round(Number(p.rating))}</span>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 lg:grid-cols-[2fr_1fr]">
        <section>
          <SectionTitle title="Upcoming Matches" href="/fixtures" cta="All fixtures" />
          {(upcoming.data ?? []).length === 0 ? (
            <EmptyState text="No scheduled matches right now." />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {(upcoming.data ?? []).map((m: any) => <MatchCard key={m.match_id} m={m} />)}
            </div>
          )}
        </section>

        <section>
          <SectionTitle title="Top Scorers" href="/ranking?tab=goals" cta="More" />
          {(scorers.data ?? []).length === 0 ? (
            <EmptyState text="No goals recorded yet." />
          ) : (
            <div className="cw-panel divide-y divide-current/10">
              {(scorers.data ?? []).map((p: any, k: number) => (
                <Link key={p.player_id} href={`/players/${p.player_code}`} className="flex items-center gap-3 px-4 py-3 hover:bg-current/5">
                  <span className="w-5 text-center text-sm font-bold text-muted">{k + 1}</span>
                  <Avatar path={p.avatar_path} name={p.display_name} size={36} ring={k === 0} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{p.display_name}</span>
                    <span className="block text-[11px] text-muted">{p.matches} matches</span>
                  </span>
                  <span className="font-display text-2xl font-bold text-gold">{p.goals}</span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}