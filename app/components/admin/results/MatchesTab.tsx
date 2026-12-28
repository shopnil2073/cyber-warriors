"use client";

import React, { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "../../../lib/cw/browser";
import { loadSidePlayers, type SidePlayers } from "../../../lib/cw/sideplayers";
import { Badge, EmptyState } from "../../ui/Section";
import { Field, Notice, inputCls } from "../../ui/auth-ui";
import ResultEditor from "../ResultEditor";

const ask = (label: string, min = 3) => {
  const v = window.prompt(`${label} (min ${min} characters)`);
  return v && v.trim().length >= min ? v.trim() : null;
};

function AwardForm({ m, kind, onDone, onCancel }: { m: any; kind: "auto" | "forfeit"; onDone: (ok: string) => void; onCancel: () => void }) {
  const sb = supabaseBrowser();
  const [side, setSide] = useState("A");
  const [type, setType] = useState("no_start_before_deadline");
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");

  async function go(e: React.FormEvent) {
    e.preventDefault();
    if (reason.trim().length < 3) return setErr("Write a reason (at least 3 characters).");
    const { error } = kind === "auto"
      ? await sb.rpc("award_auto_win", { p_match_id: m.match_id, p_awarded_side: side, p_reason_type: type, p_reason: reason.trim() })
      : await sb.rpc("award_forfeit", { p_match_id: m.match_id, p_awarded_side: side, p_reason: reason.trim() });
    if (error) return setErr(error.message);
    onDone(kind === "auto" ? "Auto Win recorded." : "Forfeit recorded.");
  }

  return (
    <form onSubmit={go} className="cw-panel space-y-3 p-4">
      {err && <Notice kind="error">{err}</Notice>}
      <p className="text-xs text-muted">{kind === "auto" ? "Auto Win (Solo/Duo rules): official 1–0." : "Forfeit (standard rules): official 0–0."}</p>
      <Field label="Winner">
        <select value={side} onChange={(e) => setSide(e.target.value)} className={inputCls}>
          <option value="A">{m.name_a}</option>
          <option value="B">{m.name_b}</option>
        </select>
      </Field>
      {kind === "auto" && (
        <Field label="Reason type">
          <select value={type} onChange={(e) => setType(e.target.value)} className={inputCls}>
            <option value="no_start_before_deadline">No start before the deadline</option>
            <option value="rule_violation">Rule violation</option>
          </select>
        </Field>
      )}
      <Field label="Reason" required><input value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} className={inputCls} /></Field>
      <div className="flex gap-2">
        <button type="submit" className="cw-btn-gold px-4 py-2 text-xs font-bold uppercase">Record</button>
        <button type="button" onClick={onCancel} className="cw-btn-ghost px-4 py-2 text-xs font-bold uppercase">Cancel</button>
      </div>
    </form>
  );
}

export default function MatchesTab() {
  const sb = supabaseBrowser();
  const [tours, setTours] = useState<any[]>([]);
  const [tid, setTid] = useState("");
  const [rows, setRows] = useState<any[]>([]);
  const [ties, setTies] = useState<any[]>([]);
  const [players, setPlayers] = useState<Record<string, SidePlayers>>({});
  const [open, setOpen] = useState<{ id: string; kind: "enter" | "correct" | "auto" | "forfeit" } | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    sb.from("tournaments").select("id,name,status").neq("status", "draft").order("created_at", { ascending: false })
      .then(({ data }) => { setTours(data ?? []); if (data?.[0]) setTid(data[0].id); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async () => {
    if (!tid) return;
    const [f, t] = await Promise.all([
      sb.from("fixtures_view").select("*").eq("tournament_id", tid).order("round_no").order("match_no").order("leg"),
      sb.from("tie_view").select("*").eq("tournament_id", tid).order("round_no").order("tie_no"),
    ]);
    setRows(f.data ?? []); setTies(t.data ?? []);
    setPlayers(await loadSidePlayers(sb, f.data ?? []));
  }, [tid]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);

  const run = async (p: PromiseLike<{ error: any }>, ok: string) => {
    const { error } = await p;
    setMsg(error ? { kind: "error", text: error.message } : { kind: "ok", text: ok });
    if (!error) { setOpen(null); load(); }
  };
  const done = (ok: string) => { setMsg({ kind: "ok", text: ok }); setOpen(null); load(); };

  const btn = "cw-btn-ghost px-3 py-1.5 text-xs font-bold uppercase";

  return (
    <div className="space-y-6">
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <select value={tid} onChange={(e) => setTid(e.target.value)} className={`${inputCls} max-w-sm`}>
        {tours.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select>

      {rows.length === 0 ? <EmptyState text="No matches in this tournament." /> : (
        <div className="space-y-3">
          {rows.map((m) => {
            const finished = m.status === "completed";
            const ready = m.name_a && m.name_b;
            const pl = players[m.match_id] ?? { A: [], B: [] };
            const isOpen = open?.id === m.match_id ? open.kind : null;
            return (
              <div key={m.match_id} className="space-y-2">
                <div className="cw-panel flex flex-wrap items-center justify-between gap-3 p-3">
                  <div className="min-w-0 text-sm">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                      {m.stage_label ?? `Round ${m.round_no}`} · #{m.match_no}{m.leg > 1 ? ` · Leg ${m.leg}` : ""}
                    </p>
                    <p className="truncate font-bold">
                      {m.name_a ?? "TBD"}{" "}
                      {finished ? <span className="text-gold">{(m.reg_a ?? 0) + (m.et_a ?? 0)} – {(m.reg_b ?? 0) + (m.et_b ?? 0)}</span> : <span className="text-muted">vs</span>}{" "}
                      {m.name_b ?? "TBD"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={finished ? "win" : m.status === "live" ? "live" : "muted"}>{m.status}</Badge>
                    {!finished && ready && m.status !== "cancelled" && (
                      <>
                        <button className={btn} onClick={() => setOpen({ id: m.match_id, kind: "enter" })}>Enter result</button>
                        <button className={btn} onClick={() => setOpen({ id: m.match_id, kind: "auto" })}>Auto Win</button>
                        <button className={btn} onClick={() => setOpen({ id: m.match_id, kind: "forfeit" })}>Forfeit</button>
                      </>
                    )}
                    {finished && (
                      <>
                        <button className={btn} onClick={() => setOpen({ id: m.match_id, kind: "correct" })}>Correct</button>
                        <button className={`${btn} text-live`} onClick={() => { const r = ask("Reason for voiding this result", 5); if (r) run(sb.rpc("void_result", { p_match_id: m.match_id, p_reason: r }), "Result voided."); }}>Void</button>
                      </>
                    )}
                  </div>
                </div>

                {isOpen === "enter" && (
                  <ResultEditor m={m} players={pl} submitLabel="Approve result" extraLabel="Note (optional)" onCancel={() => setOpen(null)}
                    onSubmit={async (final, mt, note) => {
                      const { error } = await sb.rpc("approve_result", { p_match_id: m.match_id, p_submission_id: null, p_final: final, p_motm_player_id: mt, p_note: note || null });
                      if (error) throw error;
                      done("Result recorded.");
                    }} />
                )}
                {isOpen === "correct" && (
                  <ResultEditor m={m} players={pl} submitLabel="Save correction" extraLabel="Reason for the correction" extraMin={5} onCancel={() => setOpen(null)}
                    initial={{ reg_a: m.reg_a, reg_b: m.reg_b, et_a: m.et_a, et_b: m.et_b, pen_a: m.pen_a, pen_b: m.pen_b }}
                    onSubmit={async (final, mt, reason) => {
                      const { error } = await sb.rpc("correct_result", { p_match_id: m.match_id, p_final: final, p_reason: reason, p_motm_player_id: mt });
                      if (error) throw error;
                      done("Result corrected.");
                    }} />
                )}
                {(isOpen === "auto" || isOpen === "forfeit") && (
                  <AwardForm m={m} kind={isOpen} onDone={done} onCancel={() => setOpen(null)} />
                )}
              </div>
            );
          })}
        </div>
      )}

      {ties.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-widest text-gold">Knockout ties</h3>
          {ties.map((x) => (
            <div key={x.id} className="cw-panel flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted">{x.stage_label} · tie {x.tie_no}</p>
                <p className="truncate font-bold">{x.name_a ?? "TBD"} <span className="text-muted">vs</span> {x.name_b ?? "TBD"}</p>
                <p className="text-xs text-muted">{x.status}{x.winner_name ? ` · winner: ${x.winner_name} (${x.decided_by})` : ""}</p>
              </div>
              {x.entry_a_id && x.entry_b_id && x.status !== "completed" && (
                <div className="flex flex-wrap gap-2">
                  <button className={btn} onClick={() => { const r = ask("Reason for arranging a deciding match", 5); if (r) run(sb.rpc("arrange_deciding_match", { p_tie_id: x.id, p_reason: r }), "Deciding match arranged."); }}>Deciding match</button>
                  <button className={btn} onClick={() => { const r = ask(`Reason: ${x.name_a} advances`, 5); if (r) run(sb.rpc("set_tie_winner", { p_tie_id: x.id, p_winner_entry_id: x.entry_a_id, p_reason: r }), "Winner set."); }}>{x.name_a} advances</button>
                  <button className={btn} onClick={() => { const r = ask(`Reason: ${x.name_b} advances`, 5); if (r) run(sb.rpc("set_tie_winner", { p_tie_id: x.id, p_winner_entry_id: x.entry_b_id, p_reason: r }), "Winner set."); }}>{x.name_b} advances</button>
                </div>
              )}
              {(x.decided_by === "admin_decision" || x.deciding_forced) && (
                <button className={btn} onClick={() => { const r = ask("Reason for clearing the decision", 5); if (r) run(sb.rpc("clear_tie_decision", { p_tie_id: x.id, p_reason: r }), "Decision cleared."); }}>Clear decision</button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}