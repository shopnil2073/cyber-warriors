"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "../lib/cw/browser";
import { useAuth } from "../providers";
import MatchCard from "../components/matches/MatchCard";
import { AutoWinForm, ResultForm, type SidePlayers } from "../components/matches/ResultForm";
import { EmptyState, SectionTitle } from "../components/ui/Section";
import { fmtDate, fmtTime } from "../lib/cw/format";

export default function MyMatchesPage() {
  const { user, loading } = useAuth();
  const [tab, setTab] = useState<"todo" | "done">("todo");
  const [d, setD] = useState<any>(null);
  const [open, setOpen] = useState<{ id: string; kind: "result" | "autowin" } | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    const sb = supabaseBrowser();
    const { data: ms } = await sb.from("player_matches_view").select("*").eq("player_id", user.id)
      .order("scheduled_at", { ascending: true, nullsFirst: false });
    const matches: any[] = ms ?? [];
    if (!matches.length) return setD({ matches: [], tours: {}, rules: {}, players: {}, subs: [], aw: [] });

    const mIds = matches.map((m) => m.match_id);
    const tIds = [...new Set(matches.map((m) => m.tournament_id))];
    const eIds = [...new Set(matches.flatMap((m) => [m.entry_a_id, m.entry_b_id]).filter(Boolean))];

    const [tr, rp, en, sub, aw] = await Promise.all([
      sb.from("tournaments").select("id,rule_profile,evidence_required").in("id", tIds),
      sb.from("rule_profiles").select("key,player_result_submission,auto_win_enabled"),
      sb.from("entry_display").select("entry_id,player_id,team_id,name").in("entry_id", eIds),
      sb.from("result_submissions").select("match_id,submitter_side,status,reg_a,reg_b")
        .in("match_id", mIds).in("status", ["pending", "conflict", "correction_requested"]),
      sb.from("auto_win_requests").select("match_id,status").eq("requested_by", user.id).eq("status", "pending").in("match_id", mIds),
    ]);

    const entries: Record<string, any> = {};
    (en.data ?? []).forEach((e: any) => (entries[e.entry_id] = e));
    const teamIds = [...new Set((en.data ?? []).map((e: any) => e.team_id).filter(Boolean))];
    const members: Record<string, string[]> = {};
    const names: Record<string, string> = {};
    if (teamIds.length) {
      const { data: tm } = await sb.from("team_members").select("team_id,player_id").in("team_id", teamIds);
      (tm ?? []).forEach((r: any) => (members[r.team_id] = [...(members[r.team_id] ?? []), r.player_id]));
      const pids = (tm ?? []).map((r: any) => r.player_id);
      if (pids.length) {
        const { data: pf } = await sb.from("profiles").select("id,display_name").in("id", pids);
        (pf ?? []).forEach((p: any) => (names[p.id] = p.display_name));
      }
    }
    const playersOf = (entryId: string) => {
      const e = entries[entryId];
      if (!e) return [];
      if (e.player_id) return [{ id: e.player_id as string, name: e.name as string }];
      return (members[e.team_id] ?? []).map((pid) => ({ id: pid, name: names[pid] ?? "Player" }));
    };

    const players: Record<string, SidePlayers> = {};
    matches.forEach((m) => (players[m.match_id] = { A: playersOf(m.entry_a_id), B: playersOf(m.entry_b_id) }));
    const tours: Record<string, any> = {};
    (tr.data ?? []).forEach((t: any) => (tours[t.id] = t));
    const rules: Record<string, any> = {};
    (rp.data ?? []).forEach((r: any) => (rules[r.key] = r));
    setD({ matches, tours, rules, players, subs: sub.data ?? [], aw: aw.data ?? [] });
  }, [user]);

  useEffect(() => {
    if (!loading && user) load();
  }, [loading, user, load]);

  if (loading || (user && !d)) return <p className="p-10 text-center text-sm text-muted">Loading...</p>;
  if (!user) {
    return <p className="p-10 text-center text-sm">Please <Link href="/sign-in?next=/my-matches" className="text-gold underline">sign in</Link>.</p>;
  }

  const todo = d.matches.filter((m: any) => m.status === "scheduled" || m.status === "live");
  const done = d.matches.filter((m: any) => m.status === "completed" || m.status === "cancelled").reverse();
  const list = tab === "todo" ? todo : done;
  const tabBtn = (id: "todo" | "done", label: string, n: number) => (
    <button onClick={() => setTab(id)}
      className={`px-4 py-2 text-xs font-bold uppercase tracking-wider ${tab === id ? "cw-btn-gold" : "cw-btn-ghost"}`}>
      {label} ({n})
    </button>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <SectionTitle title="My Matches" />
      <div className="flex gap-2">{tabBtn("todo", "To play", todo.length)}{tabBtn("done", "Completed", done.length)}</div>

      {list.length === 0 ? (
        <EmptyState text={tab === "todo" ? "You have no upcoming matches." : "No completed matches yet."} />
      ) : (
        <div className="space-y-6">
          {list.map((m: any) => {
            const t = d.tours[m.tournament_id];
            const r = t ? d.rules[t.rule_profile] : null;
            const ready = m.name_a && m.name_b;
            const mySub = d.subs.find((x: any) => x.match_id === m.match_id && x.submitter_side === m.side);
            const awPending = d.aw.some((x: any) => x.match_id === m.match_id);
            const form = open?.id === m.match_id ? open.kind : null;
            const finish = () => { setOpen(null); load(); };
            return (
              <div key={m.match_id} className="space-y-2">
                <MatchCard m={m} />
                {tab === "todo" && (
                  <div className="cw-panel space-y-3 p-3 text-sm">
                    {m.start_deadline && (
                      <p className="text-xs text-muted">Start deadline: {fmtDate(m.start_deadline)} {fmtTime(m.start_deadline)}</p>
                    )}
                    {!ready ? (
                      <p className="text-muted">Waiting for both players to be decided.</p>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        {!r?.player_result_submission ? (
                          <span className="text-muted">Results for this tournament are entered by admins.</span>
                        ) : mySub ? (
                          <span className="text-gold">
                            Result submitted ({mySub.reg_a}–{mySub.reg_b}) · {mySub.status.replace("_", " ")}
                          </span>
                        ) : (
                          <button onClick={() => setOpen(form === "result" ? null : { id: m.match_id, kind: "result" })}
                            className="cw-btn-gold px-3 py-1.5 text-xs font-bold uppercase">Submit result</button>
                        )}
                        {r?.auto_win_enabled &&
                          (awPending ? (
                            <span className="text-gold">Auto Win request pending admin review</span>
                          ) : (
                            <button onClick={() => setOpen(form === "autowin" ? null : { id: m.match_id, kind: "autowin" })}
                              className="cw-btn-ghost px-3 py-1.5 text-xs font-bold uppercase">Request Auto Win</button>
                          ))}
                      </div>
                    )}
                  </div>
                )}
                {form === "result" && (
                  <ResultForm m={m} userId={user.id} players={d.players[m.match_id]}
                    evidenceRequired={!!t?.evidence_required} onDone={finish} />
                )}
                {form === "autowin" && <AutoWinForm m={m} userId={user.id} onDone={finish} />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}