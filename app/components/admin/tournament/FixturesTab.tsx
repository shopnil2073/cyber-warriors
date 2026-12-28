"use client";

import React, { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "../../../lib/cw/browser";
import { roundRobin, shuffle } from "../../../lib/cw/roundrobin";
import { Notice, inputCls } from "../../ui/auth-ui";
import { EmptyState } from "../../ui/Section";

const toInput = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString("sv-SE", { timeZone: "Asia/Dhaka" }).slice(0, 16).replace(" ", "T") : "";
const fromInput = (v: string) => (v ? new Date(`${v}:00+06:00`).toISOString() : null);
const STAGE_ORDER: Record<string, number> = { league: 0, group: 1, knockout: 2 };

function MatchRow({ m, onChanged, onError }: { m: any; onChanged: () => void; onError: (s: string) => void }) {
  const sb = supabaseBrowser();
  const [at, setAt] = useState(toInput(m.scheduled_at));
  const [dl, setDl] = useState(toInput(m.start_deadline));
  const [st, setSt] = useState(m.status);
  const done = m.status === "completed";

  async function save() {
    const { error } = await sb.from("matches").update({ scheduled_at: fromInput(at), start_deadline: fromInput(dl), status: st }).eq("id", m.match_id);
    error ? onError(error.message) : onChanged();
  }
  async function del() {
    if (!confirm("Delete this match?")) return;
    const { error } = await sb.from("matches").delete().eq("id", m.match_id);
    error ? onError(error.message) : onChanged();
  }

  return (
    <div className="cw-panel grid gap-3 p-3 md:grid-cols-[1.3fr_1fr_1fr_auto] md:items-end">
      <div className="min-w-0 text-sm">
        <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
          {m.stage_label ?? `Round ${m.round_no}`} · #{m.match_no}{m.leg > 1 ? ` · Leg ${m.leg}` : ""}
        </p>
        <p className="truncate font-bold">{m.name_a ?? "TBD"} <span className="text-muted">vs</span> {m.name_b ?? "TBD"}</p>
        {done && <p className="text-xs text-gold">Completed</p>}
      </div>
      <label className="text-[11px] font-bold uppercase tracking-wider text-muted">Kick-off (BD time)
        <input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} disabled={done} className={`${inputCls} mt-1`} />
      </label>
      <label className="text-[11px] font-bold uppercase tracking-wider text-muted">Start deadline
        <input type="datetime-local" value={dl} onChange={(e) => setDl(e.target.value)} disabled={done} className={`${inputCls} mt-1`} />
      </label>
      <div className="flex gap-2">
        {!done && (
          <select value={st} onChange={(e) => setSt(e.target.value)} className={`${inputCls} w-28`}>
            <option value="scheduled">Scheduled</option>
            <option value="live">Live</option>
            <option value="cancelled">Cancelled</option>
          </select>
        )}
        {!done && <button onClick={save} className="cw-btn-gold px-3 text-xs font-bold uppercase">Save</button>}
        {!done && <button onClick={del} className="cw-btn-ghost px-3 text-xs font-bold uppercase text-live">Del</button>}
      </div>
    </div>
  );
}

function BulkRow({ g, tid, onDone, onMsg }: { g: any; tid: string; onDone: () => void; onMsg: (kind: "ok" | "error", s: string) => void }) {
  const sb = supabaseBrowser();
  const [at, setAt] = useState("");
  const [dl, setDl] = useState("");
  const [busy, setBusy] = useState(false);

  async function apply() {
    if (!at && !dl) return onMsg("error", "Choose a kick-off or a deadline time first.");
    setBusy(true);
    const patch: any = {};
    if (at) patch.scheduled_at = fromInput(at);
    if (dl) patch.start_deadline = fromInput(dl);
    const { data, error } = await sb.from("matches").update(patch)
      .eq("tournament_id", tid).eq("stage", g.stage).eq("round_no", g.round_no).eq("leg", g.leg)
      .in("status", ["scheduled", "live"]).select("id");
    if (error) { setBusy(false); return onMsg("error", error.message); }
    if (at) await sb.rpc("assign_matchdays_from_schedule", { p_tournament: tid });
    setBusy(false);
    onMsg("ok", `${g.label}: time set on ${data?.length ?? 0} matches.`);
    onDone();
  }

  return (
    <div className="grid gap-3 border-t border-current/10 py-3 md:grid-cols-[1.2fr_1fr_1fr_auto] md:items-end">
      <div>
        <p className="text-sm font-bold">{g.label}</p>
        <p className="text-xs text-muted">{g.count} matches</p>
      </div>
      <label className="text-[11px] font-bold uppercase tracking-wider text-muted">Kick-off (BD time)
        <input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} className={`${inputCls} mt-1`} />
      </label>
      <label className="text-[11px] font-bold uppercase tracking-wider text-muted">Start deadline
        <input type="datetime-local" value={dl} onChange={(e) => setDl(e.target.value)} className={`${inputCls} mt-1`} />
      </label>
      <button onClick={apply} disabled={busy} className="cw-btn-gold px-4 py-2.5 text-xs font-bold uppercase disabled:opacity-60">
        {busy ? "Applying..." : "Apply to round"}
      </button>
    </div>
  );
}

export default function FixturesTab({ t }: { t: any }) {
  const sb = supabaseBrowser();
  const [rows, setRows] = useState<any[] | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [shuf, setShuf] = useState(true);
  const [busy, setBusy] = useState(false);
  const isRR = t.structure === "single_rr" || t.structure === "double_rr";
  const isKO = t.structure === "knockout";

  const load = useCallback(async () => {
    const { data } = await sb.from("fixtures_view").select("*").eq("tournament_id", t.id)
      .order("round_no").order("match_no").order("leg");
    setRows(data ?? []);
  }, [t.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);

  async function generateRR() {
    setMsg(null);
    setBusy(true);
    try {
      const { data: es, error: e1 } = await sb.from("tournament_entries").select("id,team_id").eq("tournament_id", t.id).eq("status", "active");
      if (e1) throw e1;
      const entries = es ?? [];
      if (entries.length < 2) throw new Error("At least 2 active entries are required.");
      if (t.format !== "solo") {
        const teamIds = entries.map((e: any) => e.team_id);
        const { data: tm, error: e2 } = await sb.from("team_members").select("team_id").in("team_id", teamIds);
        if (e2) throw e2;
        const count: Record<string, number> = {};
        (tm ?? []).forEach((x: any) => (count[x.team_id] = (count[x.team_id] ?? 0) + 1));
        const bad = teamIds.filter((id: string) => (count[id] ?? 0) < (t.team_size ?? 1));
        if (bad.length) throw new Error(`${bad.length} team(s) are incomplete. Fill all teams first.`);
      }
      let ids = entries.map((e: any) => e.id as string);
      if (shuf) ids = shuffle(ids);
      const rounds = roundRobin(ids);
      const double = t.structure === "double_rr";
      const matches: any[] = [];
      const parts: any[] = [];
      const add = (round: number, no: number, a: string, b: string, leg: number) => {
        const id = crypto.randomUUID();
        matches.push({ id, tournament_id: t.id, stage: "league", stage_label: `Round ${round}`, round_no: round, match_no: no, leg, status: "scheduled" });
        parts.push({ match_id: id, tournament_id: t.id, side: "A", entry_id: a }, { match_id: id, tournament_id: t.id, side: "B", entry_id: b });
      };
      rounds.forEach((pairs, r) => pairs.forEach(([a, b], i) => add(r + 1, i + 1, a, b, 1)));
      if (double) rounds.forEach((pairs, r) => pairs.forEach(([a, b], i) => add(rounds.length + r + 1, i + 1, b, a, 2)));

      const m1 = await sb.from("matches").insert(matches);
      if (m1.error) throw m1.error;
      const m2 = await sb.from("match_participants").insert(parts);
      if (m2.error) {
        await sb.from("matches").delete().in("id", matches.map((m) => m.id));
        throw m2.error;
      }
      setMsg({ kind: "ok", text: `${matches.length} matches created.` });
      load();
    } catch (er: any) {
      setMsg({ kind: "error", text: er?.message ?? "Could not generate fixtures." });
    }
    setBusy(false);
  }

  async function generateKO() {
    setMsg(null);
    setBusy(true);
    const { data, error } = await sb.rpc("generate_knockout", { p_tournament: t.id, p_shuffle: shuf });
    setMsg(error ? { kind: "error", text: error.message } : { kind: "ok", text: `Bracket created (${data} ties).` });
    setBusy(false);
    load();
  }

  async function generateGroups() {
    setMsg(null);
    setBusy(true);
    const { data, error } = await sb.rpc("generate_group_stage", { p_tournament: t.id });
    setMsg(error ? { kind: "error", text: error.message } : { kind: "ok", text: `Group stage created (${data} matches).` });
    setBusy(false);
    load();
  }

  async function generateKOFromGroups() {
    setMsg(null);
    setBusy(true);
    const { data, error } = await sb.rpc("generate_knockout_from_groups", { p_tournament: t.id });
    setMsg(error ? { kind: "error", text: error.message } : { kind: "ok", text: `Knockout bracket created (${data} ties).` });
    setBusy(false);
    load();
  }

  async function resetAll() {
    if (!confirm("Delete ALL fixtures (and the bracket) of this tournament?")) return;
    const { error } = await sb.rpc("reset_fixtures", { p_tournament: t.id });
    setMsg(error ? { kind: "error", text: error.message } : { kind: "ok", text: "All fixtures deleted." });
    load();
  }

  async function matchdays() {
    const { data, error } = await sb.rpc("assign_matchdays_from_schedule", { p_tournament: t.id });
    setMsg(error ? { kind: "error", text: error.message } : { kind: "ok", text: `Matchdays assigned (${data} matches).` });
    load();
  }

  if (!rows) return <p className="text-sm text-muted">Loading...</p>;

  const hasLegs = rows.some((r) => r.stage === "knockout" && r.leg >= 2);
  const groups = new Map<string, any>();
  for (const r of rows) {
    const key = `${r.stage}|${r.round_no}|${r.leg}`;
    if (!groups.has(key)) {
      const base = r.stage === "knockout" ? r.stage_label ?? `Round ${r.round_no}`
        : r.stage === "group" ? `Group stage · Round ${r.round_no}` : `Round ${r.round_no}`;
      const legTxt = r.stage === "knockout" && (hasLegs || r.leg >= 3) ? (r.leg >= 3 ? " · Deciding match" : ` · Leg ${r.leg}`) : "";
      groups.set(key, { key, stage: r.stage, round_no: r.round_no, leg: r.leg, label: base + legTxt, count: 0 });
    }
    groups.get(key).count++;
  }
  const bulk = [...groups.values()].sort((a, b) =>
    (STAGE_ORDER[a.stage] - STAGE_ORDER[b.stage]) || (a.round_no - b.round_no) || (a.leg - b.leg));

  return (
    <div className="space-y-5">
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}

      <div className="cw-panel space-y-3 p-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-gold">Generator</h3>
        {t.structure === "groups_knockout" ? (
          <div className="space-y-2">
            {!rows.some((r) => r.stage === "group") && (
              <button onClick={generateGroups} disabled={busy} className="cw-btn-gold px-4 py-2 text-xs font-bold uppercase disabled:opacity-60">
                Generate group stage
              </button>
            )}
            {rows.some((r) => r.stage === "group") && !rows.some((r) => r.stage === "knockout") && (
              <button onClick={generateKOFromGroups} disabled={busy} className="cw-btn-gold px-4 py-2 text-xs font-bold uppercase disabled:opacity-60">
                Generate knockout from groups
              </button>
            )}
            <p className="text-xs text-muted">First assign groups in the Groups tab. The knockout can be generated after every group match is completed and all ties are resolved in the Standings tab.</p>
          </div>
        ) : rows.length > 0 ? (
          <p className="text-sm text-muted">Fixtures already exist. To regenerate, delete all fixtures first.</p>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={shuf} onChange={(e) => setShuf(e.target.checked)} /> Shuffle order
            </label>
            {isRR && (
              <button onClick={generateRR} disabled={busy} className="cw-btn-gold px-4 py-2 text-xs font-bold uppercase disabled:opacity-60">
                {busy ? "Generating..." : `Generate ${t.structure === "double_rr" ? "double" : "single"} round-robin`}
              </button>
            )}
            {isKO && (
              <button onClick={generateKO} disabled={busy} className="cw-btn-gold px-4 py-2 text-xs font-bold uppercase disabled:opacity-60">
                {busy ? "Generating..." : "Generate knockout bracket"}
              </button>
            )}
          </div>
        )}
        {rows.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button onClick={matchdays} className="cw-btn-ghost px-4 py-2 text-xs font-bold uppercase">Assign matchdays from schedule</button>
            <button onClick={resetAll} className="cw-btn-ghost px-4 py-2 text-xs font-bold uppercase text-live">Delete all fixtures</button>
          </div>
        )}
      </div>

      {bulk.length > 0 && (
        <details className="cw-panel p-4" open>
          <summary className="cursor-pointer text-xs font-bold uppercase tracking-widest text-gold">Bulk schedule by round</summary>
          <p className="mt-2 text-xs text-muted">
            One click sets the same kick-off and/or deadline for every unfinished match of that round. Leave a field empty to keep it unchanged. Matchdays are updated automatically.
          </p>
          <div className="mt-2">
            {bulk.map((g) => (
              <BulkRow key={g.key} g={g} tid={t.id} onDone={load} onMsg={(kind, text) => setMsg({ kind, text })} />
            ))}
          </div>
        </details>
      )}

      {rows.length === 0 ? (
        <EmptyState text="No fixtures yet." />
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-muted">{rows.length} matches. Times are Bangladesh time (UTC+6).</p>
          {rows.map((m) => (
            <MatchRow key={m.match_id} m={m} onChanged={load} onError={(s) => setMsg({ kind: "error", text: s })} />
          ))}
        </div>
      )}
    </div>
  );
}