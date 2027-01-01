"use client";

import React, { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "../../../lib/cw/browser";
import { loadSidePlayers, type SidePlayers } from "../../../lib/cw/sideplayers";
import { Badge, EmptyState } from "../../ui/Section";
import { Notice, inputCls } from "../../ui/auth-ui";
import ResultEditor from "../ResultEditor";
import EvidenceLinks from "../EvidenceLinks";

const ask = (label: string) => {
  const v = window.prompt(`${label} (min 3 characters)`);
  return v && v.trim().length >= 3 ? v.trim() : null;
};

export default function PendingTab() {
  const sb = supabaseBrowser();
  const [subs, setSubs] = useState<any[] | null>(null);
  const [fx, setFx] = useState<Record<string, any>>({});
  const [players, setPlayers] = useState<Record<string, SidePlayers>>({});
  const [names, setNames] = useState<Record<string, string>>({});
  const [motm, setMotm] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    const { data } = await sb.from("result_submissions").select("*").in("status", ["pending", "conflict"]).order("created_at");
    const list = data ?? [];
    const mIds = [...new Set(list.map((s: any) => s.match_id))];
    const f: Record<string, any> = {};
    let sp: Record<string, SidePlayers> = {};
    if (mIds.length) {
      const { data: ms } = await sb.from("fixtures_view").select("*").in("match_id", mIds);
      (ms ?? []).forEach((m: any) => (f[m.match_id] = m));
      sp = await loadSidePlayers(sb, ms ?? []);
    }
    const pids = [...new Set(list.map((s: any) => s.submitted_by))];
    const nm: Record<string, string> = {};
    Object.values(sp).forEach((v) => [...v.A, ...v.B].forEach((p) => (nm[p.id] = p.name)));
    if (pids.length) {
      const { data: pf } = await sb.from("profiles").select("id,display_name").in("id", pids);
      (pf ?? []).forEach((p: any) => (nm[p.id] = p.display_name));
    }
    const mt: Record<string, string> = {};
    list.forEach((s: any) => s.suggested_motm_player_id && (mt[s.id] = s.suggested_motm_player_id));
    setFx(f); setPlayers(sp); setNames(nm); setMotm(mt); setSubs(list);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);

  const run = async (p: PromiseLike<{ error: any }>, ok: string) => {
    const { error } = await p;
    setMsg(error ? { kind: "error", text: error.message } : { kind: "ok", text: ok });
    if (!error) { setEditing(null); load(); }
  };

  if (!subs) return <p className="text-sm text-muted">Loading...</p>;
  if (subs.length === 0) return <EmptyState text="No results are waiting for a decision." />;

  return (
    <div className="space-y-4">
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {subs.map((s) => {
        const m = fx[s.match_id];
        if (!m) return null;
        const pl = players[s.match_id] ?? { A: [], B: [] };
        const all = [...pl.A, ...pl.B];
        const goals: Record<string, string> = {};
        (s.player_goals ?? []).forEach((g: any) => (goals[g.player_id] = String(g.goals)));
        return (
          <div key={s.id} className="cw-panel space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                {m.tournament_name} · {m.stage_label ?? `Round ${m.round_no}`}{m.leg > 1 ? ` · Leg ${m.leg}` : ""}
              </p>
              <Badge tone={s.status === "conflict" ? "live" : "gold"}>{s.status}</Badge>
            </div>
            <p className="font-display text-2xl font-bold uppercase">
              {m.name_a} <span className="text-gold">{s.reg_a} – {s.reg_b}</span> {m.name_b}
            </p>
            <p className="text-xs text-muted">
              {s.et_played ? `Extra time ${s.et_a}–${s.et_b} · ` : ""}{s.pens_played ? `Penalties ${s.pen_a}–${s.pen_b} · ` : ""}
              Submitted by {names[s.submitted_by] ?? "player"} (side {s.submitter_side})
            </p>
            {(s.player_goals ?? []).length > 0 && (
              <p className="text-xs">Goals: {(s.player_goals as any[]).map((g) => `${names[g.player_id] ?? "Player"} ${g.goals}`).join(" · ")}</p>
            )}
            {s.note && <p className="text-xs italic text-muted">“{s.note}”</p>}
            <EvidenceLinks paths={s.evidence_paths ?? []} />
            {s.fb_post_url ? (
              <a href={s.fb_post_url} target="_blank" rel="noopener noreferrer"
                className="inline-block text-xs font-bold uppercase text-gold underline">Open the Facebook post ↗</a>
            ) : (
              <span className="text-xs text-muted">No Facebook link (not required for this match)</span>
            )}

            {editing === s.id ? (
              <ResultEditor
                m={m} players={pl} submitLabel="Save & approve" extraLabel="Note (optional)"
                initial={{ reg_a: s.reg_a, reg_b: s.reg_b, et_a: s.et_a, et_b: s.et_b, pen_a: s.pen_a, pen_b: s.pen_b, goals, motm: motm[s.id] ?? "" }}
                onCancel={() => setEditing(null)}
                onSubmit={async (final, mt, note) => {
                  const { error } = await sb.rpc("approve_result", {
                    p_match_id: s.match_id, p_submission_id: s.id, p_final: final, p_motm_player_id: mt, p_note: note || null,
                  });
                  if (error) throw error;
                  setMsg({ kind: "ok", text: "Edited result approved." });
                  setEditing(null); load();
                }}
              />
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <select value={motm[s.id] ?? ""} onChange={(e) => setMotm((x) => ({ ...x, [s.id]: e.target.value }))} className={`${inputCls} w-48`}>
                  <option value="">No MOTM</option>
                  {all.map((p) => <option key={p.id} value={p.id}>MOTM: {p.name}</option>)}
                </select>
                <button className="cw-btn-gold px-3 py-2 text-xs font-bold uppercase"
                  onClick={() => run(sb.rpc("approve_result", { p_match_id: s.match_id, p_submission_id: s.id, p_final: null, p_motm_player_id: motm[s.id] || null, p_note: null }), "Result approved.")}>
                  Approve
                </button>
                <button className="cw-btn-ghost px-3 py-2 text-xs font-bold uppercase" onClick={() => setEditing(s.id)}>Edit & approve</button>
                <button className="cw-btn-ghost px-3 py-2 text-xs font-bold uppercase"
                  onClick={() => { const r = ask("Correction needed. What should the player fix?"); if (r) run(sb.rpc("request_correction", { p_submission_id: s.id, p_reason: r }), "Correction requested."); }}>
                  Request correction
                </button>
                <button className="cw-btn-ghost px-3 py-2 text-xs font-bold uppercase text-live"
                  onClick={() => { const r = ask("Reason for rejecting"); if (r) run(sb.rpc("reject_submission", { p_submission_id: s.id, p_reason: r }), "Submission rejected."); }}>
                  Reject
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}