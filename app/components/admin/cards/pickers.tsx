"use client";

import React, { useEffect, useState } from "react";
import { supabaseBrowser } from "../../../lib/cw/browser";
import { cleanSearch, storageUrl } from "../../../lib/cw/format";
import { toDataUrl } from "../../../lib/cw/cards";
import Avatar from "../../ui/Avatar";
import { inputCls } from "../../ui/auth-ui";

export type PickedPlayer = { id: string; name: string; code: string; city: string | null; avatar: string | null; stats: any | null };

export function PlayerPicker({ onPick }: { onPick: (p: PickedPlayer) => void }) {
  const [q, setQ] = useState("");
  const [res, setRes] = useState<any[]>([]);
  useEffect(() => {
    const term = cleanSearch(q);
    if (term.length < 2) { setRes([]); return; }
    const h = setTimeout(async () => {
      const { data } = await supabaseBrowser().from("profiles").select("id,display_name,player_code,city,avatar_path")
        .or(`display_name.ilike.*${term}*,player_code.ilike.*${term}*`).limit(8);
      setRes(data ?? []);
    }, 300);
    return () => clearTimeout(h);
  }, [q]);

  async function pick(r: any) {
    const url = storageUrl("avatars", r.avatar_path);
    let avatar: string | null = null;
    if (url) { try { avatar = await toDataUrl(url); } catch { avatar = url; } }
    const { data: st } = await supabaseBrowser().from("ranking_view").select("*").eq("player_id", r.id).maybeSingle();
    onPick({ id: r.id, name: r.display_name, code: r.player_code, city: r.city, avatar, stats: st });
    setQ(""); setRes([]);
  }

  return (
    <div className="space-y-2">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search player (min 2 letters)" className={inputCls} />
      {res.length > 0 && (
        <div className="cw-panel divide-y divide-current/10">
          {res.map((r) => (
            <button key={r.id} type="button" onClick={() => pick(r)} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-current/5">
              <Avatar path={r.avatar_path} name={r.display_name} size={28} />
              <span className="flex-1 truncate text-sm font-medium">{r.display_name}</span>
              <span className="text-xs text-muted">{r.player_code}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function TournamentPicker({ onPick, only }: { onPick: (t: any) => void; only?: string[] }) {
  const [list, setList] = useState<any[]>([]);
  useEffect(() => {
    supabaseBrowser().from("tournaments").select("*").neq("status", "archived").order("created_at", { ascending: false })
      .then(({ data }) => setList((data ?? []).filter((t: any) => !only || only.includes(t.structure))));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <select defaultValue="" onChange={(e) => { const t = list.find((x) => x.id === e.target.value); if (t) onPick(t); }} className={inputCls}>
      <option value="" disabled>Choose a tournament</option>
      {list.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
    </select>
  );
}

export function MatchPicker({ onPick }: { onPick: (m: any) => void }) {
  const [tid, setTid] = useState("");
  const [rows, setRows] = useState<any[]>([]);
  useEffect(() => {
    if (!tid) return;
    supabaseBrowser().from("fixtures_view").select("*").eq("tournament_id", tid).eq("status", "completed")
      .order("scheduled_at", { ascending: false, nullsFirst: false }).limit(100)
      .then(({ data }) => setRows(data ?? []));
  }, [tid]);
  return (
    <div className="space-y-2">
      <TournamentPicker onPick={(t) => setTid(t.id)} />
      {tid && (
        <select defaultValue="" onChange={(e) => { const m = rows.find((x) => x.match_id === e.target.value); if (m) onPick(m); }} className={inputCls}>
          <option value="" disabled>{rows.length ? "Choose a completed match" : "No completed matches"}</option>
          {rows.map((m) => (
            <option key={m.match_id} value={m.match_id}>
              {m.name_a} {(m.reg_a ?? 0) + (m.et_a ?? 0)}–{(m.reg_b ?? 0) + (m.et_b ?? 0)} {m.name_b} · {m.stage_label ?? `R${m.round_no}`}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}