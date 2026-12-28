import React from "react";
import { notFound } from "next/navigation";
import { supabasePublic } from "../../lib/cw/public";
import PlayerHeader from "../../components/player/PlayerHeader";
import StatGrid from "../../components/player/StatGrid";
import FixtureList from "../../components/matches/FixtureList";
import { SectionTitle } from "../../components/ui/Section";

export const revalidate = 60;

export default async function PlayerPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const sb = supabasePublic();
  const { data: p } = await sb.from("profiles")
    .select("id,player_code,display_name,device,city,avatar_path,konami_uid")
    .eq("player_code", decodeURIComponent(code).toUpperCase()).maybeSingle();
  if (!p) notFound();

  const [rk, contact, matches] = await Promise.all([
    sb.from("ranking_view").select("*").eq("player_id", p.id).maybeSingle(),
    sb.from("profile_contacts").select("facebook_url,whatsapp,discord,is_public").eq("user_id", p.id).maybeSingle(),
    sb.from("player_matches_view").select("*").eq("player_id", p.id)
      .order("scheduled_at", { ascending: false, nullsFirst: false }).limit(12),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8">
      <PlayerHeader p={p} contact={contact.data?.is_public ? contact.data : null} />
      <section>
        <SectionTitle title="Statistics" href="/ranking" cta="Ranking" />
        <StatGrid s={rk.data} />
      </section>
      <section>
        <SectionTitle title="Recent Matches" />
        <FixtureList matches={(matches.data ?? []) as any[]} />
      </section>
    </div>
  );
}