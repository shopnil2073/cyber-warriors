"use client";

import React, { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "../../../lib/cw/browser";
import { Notice, inputCls } from "../../ui/auth-ui";
import { EmptyState } from "../../ui/Section";

function TieInput({ r, onSaved, onError }: { r: any; onSaved: () => void; onError: (s: string) => void }) {
  const [v, setV] = useState(r.tiebreak_rank ?? "");
  async function save() {
    const { error } = await supabaseBrowser().from("tournament_entries")
      .update({ tiebreak_rank: v === "" ? null : Number(v) }).eq("id", r.entry_id);
    error ? onError(error.message) : onSaved();
  }
  return (
    <span className="flex items-center gap-1">
      <input type="number" min={1} value={v} onChange={(e) => setV(e.target.value)} className={`${inputCls} w-16 py-1`} />
      <button onClick={save} className="cw-btn-ghost px-2 py-1 text-[11px] font-bold uppercase">Save</button>
    </span>
  );
}

export default function StandingsTab({ t }: { t: any }) {
  const sb = supabaseBrowser();
  const [rows, setRows] = useState<any[] | null>(null);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const { data } = await sb.rpc("standings", { p_tournament: t.id });
    setRows(data ?? []);
  }, [t.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);

  if (!rows) return <p className="text-sm text-muted">Loading...</p>;
  if (rows.length === 0) return <EmptyState text="No entries yet." />;

  const anyTied = rows.some((r) => r.tied);
  return (
    <div className="space-y-5">
      {err && <Notice kind="error">{err}</Notice>}
      <p className="text-xs text-muted">
        Order: points → goal difference → goals scored → head-to-head → wins → admin tie-break rank (lower number ranks higher).
        {anyTied && <span className="ml-1 font-bold text-gold">Teams marked “Level” need a tie-break rank before the knockout can be generated.</span>}
      </p>
      {[...new Set(rows.map((r) => r.group_name ?? ""))].map((g) => (
        <div key={g} className="space-y-2">
          {g && <h3 className="text-xs font-bold uppercase tracking-widest text-gold">Group {g}</h3>}
          <div className="cw-panel overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-current/10 text-left text-[11px] uppercase tracking-wider text-muted">
                  <th className="px-3 py-2.5">#</th><th className="px-3 py-2.5">Name</th>
                  <th className="px-2 py-2.5 text-right">P</th><th className="px-2 py-2.5 text-right">GD</th>
                  <th className="px-2 py-2.5 text-right">GF</th><th className="px-2 py-2.5 text-right">H2H</th>
                  <th className="px-2 py-2.5 text-right">Pts</th><th className="px-3 py-2.5">Tie-break rank</th>
                </tr>
              </thead>
              <tbody>
                {rows.filter((r) => (r.group_name ?? "") === g).map((r) => (
                  <tr key={r.entry_id} className="border-b border-current/5">
                    <td className="px-3 py-2 font-bold">{r.rank}</td>
                    <td className="px-3 py-2">{r.name} {r.tied && <span className="ml-1 text-[10px] font-bold uppercase text-live">Level</span>}</td>
                    <td className="px-2 py-2 text-right">{r.played}</td>
                    <td className="px-2 py-2 text-right">{r.goal_difference}</td>
                    <td className="px-2 py-2 text-right">{r.goals_for}</td>
                    <td className="px-2 py-2 text-right">{r.h2h_points}</td>
                    <td className="px-2 py-2 text-right font-bold text-gold">{r.points}</td>
                    <td className="px-3 py-2"><TieInput key={`${r.entry_id}-${r.tiebreak_rank}`} r={r} onSaved={load} onError={setErr} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}