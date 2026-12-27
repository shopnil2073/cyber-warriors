import React from "react";
import { supabasePublic } from "../lib/cw/public";
import FixtureList from "../components/matches/FixtureList";
import { SectionTitle } from "../components/ui/Section";

export const metadata = { title: "Fixtures · Cyber Warriors Club" };

const STATUS_MAP: Record<string, string> = { upcoming: "scheduled", live: "live", completed: "completed" };
const sel = "h-10 min-w-40 bg-elevated px-3 text-sm text-ink shadow-[inset_0_0_0_1px_var(--line)] outline-none";

export default async function FixturesPage({ searchParams }: { searchParams: Promise<{ tournament?: string; status?: string }> }) {
  const sp = await searchParams;
  const status = STATUS_MAP[sp.status ?? ""] ? sp.status! : "";
  const sb = supabasePublic();

  const { data: tours } = await sb.from("tournaments").select("slug,name").neq("status", "archived").neq("status", "draft")
    .order("created_at", { ascending: false });

  let q = sb.from("fixtures_view").select("*")
    .order("scheduled_at", { ascending: status !== "completed", nullsFirst: false })
    .order("match_no").limit(300);
  if (sp.tournament) q = q.eq("tournament_slug", sp.tournament);
  if (status) q = q.eq("status", STATUS_MAP[status]);
  const { data } = await q;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <SectionTitle title="Fixtures" />
      <form className="cw-panel mb-6 flex flex-wrap items-end gap-3 p-4">
        <label className="space-y-1 text-[11px] font-bold uppercase tracking-wider text-muted">
          Tournament
          <select name="tournament" defaultValue={sp.tournament ?? ""} className={`${sel} block`}>
            <option value="">All tournaments</option>
            {(tours ?? []).map((t: any) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-[11px] font-bold uppercase tracking-wider text-muted">
          Status
          <select name="status" defaultValue={status} className={`${sel} block`}>
            <option value="">All</option>
            <option value="upcoming">Upcoming</option>
            <option value="live">Live</option>
            <option value="completed">Completed</option>
          </select>
        </label>
        <button type="submit" className="cw-btn-gold h-10 px-6 text-xs font-bold uppercase tracking-wider">Filter</button>
      </form>
      <FixtureList matches={(data ?? []) as any[]} />
    </div>
  );
}