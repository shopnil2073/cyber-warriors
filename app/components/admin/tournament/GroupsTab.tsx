"use client";

import React, { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "../../../lib/cw/browser";
import { Notice, inputCls } from "../../ui/auth-ui";

export default function GroupsTab({ t }: { t: any }) {
  const sb = supabaseBrowser();
  const [groups, setGroups] = useState<any[]>([]);
  const [entries, setEntries] = useState<any[]>([]);
  const [locked, setLocked] = useState(false);
  const [shuf, setShuf] = useState(true);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    const [g, e, nm, gm] = await Promise.all([
      sb.from("tournament_groups").select("id,name,position").eq("tournament_id", t.id).order("position"),
      sb.from("tournament_entries").select("id,group_id").eq("tournament_id", t.id).eq("status", "active"),
      sb.from("entry_display").select("entry_id,name").eq("tournament_id", t.id),
      sb.from("matches").select("id", { count: "exact", head: true }).eq("tournament_id", t.id).eq("stage", "group"),
    ]);
    const names: Record<string, string> = {};
    (nm.data ?? []).forEach((x: any) => (names[x.entry_id] = x.name));
    setGroups(g.data ?? []);
    setEntries((e.data ?? []).map((x: any) => ({ ...x, name: names[x.id] ?? "Entry" })));
    setLocked((gm.count ?? 0) > 0);
  }, [t.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);

  async function auto() {
    const { error } = await sb.rpc("setup_groups", { p_tournament: t.id, p_shuffle: shuf });
    setMsg(error ? { kind: "error", text: error.message } : { kind: "ok", text: "Groups created and players distributed." });
    load();
  }
  async function move(entryId: string, groupId: string) {
    const { error } = await sb.from("tournament_entries").update({ group_id: groupId || null }).eq("id", entryId);
    if (error) setMsg({ kind: "error", text: error.message });
    load();
  }

  const unassigned = entries.filter((x) => !x.group_id);

  return (
    <div className="space-y-5">
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <div className="cw-panel space-y-3 p-4">
        <p className="text-sm text-muted">
          {t.groups_count} groups · top {t.qualifiers_per_group} of each group qualify. {locked && "Group matches exist, so groups are locked. Delete all fixtures to change them."}
        </p>
        {!locked && (
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={shuf} onChange={(e) => setShuf(e.target.checked)} /> Shuffle (draw)</label>
            <button onClick={auto} className="cw-btn-gold px-4 py-2 text-xs font-bold uppercase">Auto-assign groups</button>
          </div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {groups.map((g) => (
          <div key={g.id} className="cw-panel space-y-2 p-4">
            <h3 className="font-display text-xl font-bold uppercase text-gold">Group {g.name}</h3>
            {entries.filter((x) => x.group_id === g.id).map((x) => (
              <div key={x.id} className="flex items-center justify-between gap-2 text-sm">
                <span className="truncate">{x.name}</span>
                <select disabled={locked} value={g.id} onChange={(e) => move(x.id, e.target.value)} className={`${inputCls} w-24`}>
                  {groups.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              </div>
            ))}
          </div>
        ))}
      </div>

      {unassigned.length > 0 && (
        <div className="cw-panel space-y-2 p-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-gold">Not in a group yet</h3>
          {unassigned.map((x) => (
            <div key={x.id} className="flex items-center justify-between gap-2 text-sm">
              <span className="truncate">{x.name}</span>
              <select disabled={locked} value="" onChange={(e) => move(x.id, e.target.value)} className={`${inputCls} w-24`}>
                <option value="">—</option>
                {groups.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}