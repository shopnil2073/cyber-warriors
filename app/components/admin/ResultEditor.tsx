"use client";

import React, { useState } from "react";
import { Field, Notice, inputCls } from "../ui/auth-ui";
import type { SidePlayers } from "../../lib/cw/sideplayers";

const num = (v: string) => (v.trim() === "" ? null : Number(v));
const str = (v: any) => (v == null ? "" : String(v));

export type EditorInitial = {
  reg_a?: number; reg_b?: number; et_a?: number | null; et_b?: number | null; pen_a?: number | null; pen_b?: number | null;
  goals?: Record<string, string>; motm?: string | null;
};

export default function ResultEditor({
  m, players, initial, submitLabel, extraLabel, extraMin = 0, onSubmit, onCancel,
}: {
  m: any; players: SidePlayers; initial?: EditorInitial; submitLabel: string;
  extraLabel?: string; extraMin?: number;
  onSubmit: (final: any, motm: string | null, extra: string) => Promise<void>;
  onCancel: () => void;
}) {
  const ko = m.stage === "knockout";
  const [s, setS] = useState({
    ra: str(initial?.reg_a), rb: str(initial?.reg_b), ea: str(initial?.et_a), eb: str(initial?.et_b),
    pa: str(initial?.pen_a), pb: str(initial?.pen_b), extra: "", motm: initial?.motm ?? "",
  });
  const [et, setEt] = useState(initial?.et_a != null);
  const [pen, setPen] = useState(initial?.pen_a != null);
  const [goals, setGoals] = useState<Record<string, string>>(initial?.goals ?? {});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof s) => (e: React.ChangeEvent<any>) => setS((p) => ({ ...p, [k]: e.target.value }));
  const team = players.A.length > 1 || players.B.length > 1;
  const all = [...players.A, ...players.B];

  async function go(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const ra = num(s.ra), rb = num(s.rb), ea = num(s.ea), eb = num(s.eb), pa = num(s.pa), pb = num(s.pb);
    if (ra == null || rb == null) return setError("Enter both regulation scores.");
    if (et && (ea == null || eb == null || ra !== rb)) return setError("Extra time needs both scores and a level regulation score.");
    const totA = ra + (et ? ea! : 0), totB = rb + (et ? eb! : 0);
    if (pen && (pa == null || pb == null || pa === pb || totA !== totB)) return setError("Penalties need two different scores after a level match.");
    let player_goals: any = null;
    if (team) {
      const sum = (l: typeof players.A) => l.reduce((t, p) => t + Number(goals[p.id] || 0), 0);
      if (sum(players.A) !== totA || sum(players.B) !== totB) return setError(`Player goals must add up to the team score (${totA} – ${totB}).`);
      player_goals = all.map((p) => ({ player_id: p.id, goals: Number(goals[p.id] || 0) }));
    }
    if (extraLabel && s.extra.trim().length < extraMin) return setError(`${extraLabel}: at least ${extraMin} characters.`);
    setBusy(true);
    try {
      await onSubmit(
        { reg_a: ra, reg_b: rb, et_a: et ? ea : null, et_b: et ? eb : null, pen_a: pen ? pa : null, pen_b: pen ? pb : null, player_goals },
        s.motm || null, s.extra.trim()
      );
    } catch (er: any) {
      setError(er?.message ?? "Failed.");
      setBusy(false);
    }
  }

  const sc = (k: "ra" | "rb" | "ea" | "eb" | "pa" | "pb", label: string) => (
    <Field label={label}><input type="number" min={0} max={99} value={s[k]} onChange={set(k)} className={inputCls} /></Field>
  );

  return (
    <form onSubmit={go} className="cw-panel space-y-4 p-4">
      {error && <Notice kind="error">{error}</Notice>}
      <div className="grid grid-cols-2 gap-3">{sc("ra", m.name_a ?? "Side A")}{sc("rb", m.name_b ?? "Side B")}</div>
      {ko && (
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={et} onChange={(e) => setEt(e.target.checked)} /> Extra time played</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={pen} onChange={(e) => setPen(e.target.checked)} /> Penalties played</label>
        </div>
      )}
      {et && <div className="grid grid-cols-2 gap-3">{sc("ea", "Extra time A")}{sc("eb", "Extra time B")}</div>}
      {pen && <div className="grid grid-cols-2 gap-3">{sc("pa", "Penalties A")}{sc("pb", "Penalties B")}</div>}
      {team && (
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Goals per player</p>
          <div className="grid grid-cols-2 gap-3">
            {all.map((p) => (
              <Field key={p.id} label={p.name}>
                <input type="number" min={0} max={99} value={goals[p.id] ?? ""} onChange={(e) => setGoals((g) => ({ ...g, [p.id]: e.target.value }))} className={inputCls} />
              </Field>
            ))}
          </div>
        </div>
      )}
      <Field label="Man of the Match (confirmed)">
        <select value={s.motm} onChange={set("motm")} className={inputCls}>
          <option value="">None</option>
          {all.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </Field>
      {extraLabel && <Field label={extraLabel} required={extraMin > 0}><input value={s.extra} onChange={set("extra")} maxLength={500} className={inputCls} /></Field>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className="cw-btn-gold px-5 py-2.5 text-xs font-bold uppercase disabled:opacity-60">{busy ? "Saving..." : submitLabel}</button>
        <button type="button" onClick={onCancel} className="cw-btn-ghost px-5 py-2.5 text-xs font-bold uppercase">Cancel</button>
      </div>
    </form>
  );
}