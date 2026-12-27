"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "../lib/cw/browser";
import { useAuth } from "../providers";
import PlayerHeader from "../components/player/PlayerHeader";
import StatGrid from "../components/player/StatGrid";
import FixtureList from "../components/matches/FixtureList";
import { Notice } from "../components/ui/auth-ui";
import { SectionTitle } from "../components/ui/Section";

export default function ProfilePage() {
  const { user, loading, access, signOut } = useAuth();
  const [d, setD] = useState<any>(null);

  useEffect(() => {
    if (loading || !user) return;
    const sb = supabaseBrowser();
    (async () => {
      const [p, rk, c, ms] = await Promise.all([
        sb.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        sb.from("ranking_view").select("*").eq("player_id", user.id).maybeSingle(),
        sb.from("profile_contacts").select("*").eq("user_id", user.id).maybeSingle(),
        sb.from("player_matches_view").select("*").eq("player_id", user.id)
          .order("scheduled_at", { ascending: false, nullsFirst: false }).limit(4),
      ]);
      setD({ p: p.data, rk: rk.data, c: c.data, ms: ms.data ?? [] });
    })();
  }, [loading, user]);

  if (loading || (user && !d)) return <p className="p-10 text-center text-sm text-muted">Loading...</p>;
  if (!user) {
    return (
      <p className="p-10 text-center text-sm">
        Please <Link href="/sign-in?next=/profile" className="text-gold underline">sign in</Link>.
      </p>
    );
  }
  if (!d.p) return <p className="p-10 text-center text-sm text-muted">Profile not found. Please sign out and in again.</p>;

  const btn = "cw-btn-ghost px-3 py-1.5 text-xs font-bold uppercase tracking-wider";
  const actions = (
    <div className="flex flex-wrap justify-center gap-2 pt-1 sm:justify-start">
      <Link href="/complete-profile" className="cw-btn-gold px-3 py-1.5 text-xs font-bold uppercase tracking-wider">Edit profile</Link>
      <Link href="/my-matches" className={btn}>My matches</Link>
      <Link href={`/players/${d.p.player_code}`} className={btn}>Public profile</Link>
      {access && <Link href="/admin" className={btn}>Admin panel</Link>}
      <button onClick={signOut} className={btn}>Sign out</button>
    </div>
  );

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8">
      {!d.p.profile_completed && (
        <Notice kind="info">
          Your profile is incomplete. <Link href="/complete-profile" className="underline">Complete it</Link> to enter tournaments.
        </Notice>
      )}
      <PlayerHeader p={d.p} contact={d.c} actions={actions} />
      <section>
        <SectionTitle title="My Statistics" />
        <StatGrid s={d.rk} />
      </section>
      <section>
        <SectionTitle title="Recent Matches" href="/my-matches" cta="All my matches" />
        <FixtureList matches={d.ms} />
      </section>
    </div>
  );
}