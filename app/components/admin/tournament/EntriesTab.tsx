"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { supabaseBrowser } from "../../../lib/cw/browser";
import { cleanSearch } from "../../../lib/cw/format";
import Avatar from "../../ui/Avatar";
import { Notice, inputCls } from "../../ui/auth-ui";
import { EmptyState } from "../../ui/Section";

type Prof = { id: string; display_name: string; player_code: string; avatar_path: string | null };

function PlayerSearch({ taken, onPick }: { taken: Set<string>; onPick: (p: Prof) => void }) {
  const [q, setQ] = useState("");
  const [res, setRes] = useState<Prof[]>([]);
  useEffect(() => {
    const term = cleanSearch(q);
    if (term.length < 2) { setRes([]); return; }
    const h = setTimeout(async () => {
      const { data } = await supabaseBrowser().from("profiles").select("id,display_name,player_code,avatar_path")
        .or(`display_name.ilike.*${term}*,player_code.ilike.*${term}*`).limit(8);
      setRes(((data ?? []) as Prof[]).filter((p) => !taken.has(p.id)));
    }, 300);
    return () => clearTimeout(h);
  }, [q, taken]);

  return (
    <div className="space-y-2">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search player by name or code (min 2 letters)" className={inputCls} />
      {res.length > 0 && (
        <div className="cw-panel divide-y divide-current/10">
          {res.map((p) => (
            <button key={p.id} type="button" onClick={() => { onPick(p); setQ(""); setRes([]); }}
              className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-current/5">
              <Avatar path={p.avatar_path} name={p.display_name} size={28} />
              <span className="flex-1 truncate text-sm font-medium">{p.display_name}</span>
              <span className="text-xs text-muted">{p.player_code}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function EntriesTab({ t }: { t: any }) {
  const sb = supabaseBrowser();
  const solo = t.format === "solo";
  const [entries, setEntries] = useState<any[]>([]);
  const [teams, setTeams] = useState<Record<string, string>>({});
  const [members, setMembers] = useState<Record<string, string[]>>({});
  const [profs, setProfs] = useState<Record<string, Prof>>({});
  const [teamName, setTeamName] = useState("");
  const [addingFor, setAddingFor] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    const { data: es } = await sb.from("tournament_entries").select("id,entry_type,player_id,team_id,status").eq("tournament_id", t.id).order("created_at");
    const list = es ?? [];
    const teamIds = list.map((e: any) => e.team_id).filter(Boolean);
    const tn: Record<string, string> = {};
    const mem: Record<string, string[]> = {};
    let pids: string[] = list.map((e: any) => e.player_id).filter(Boolean);
    if (teamIds.length) {
      const [a, b] = await Promise.all([
        sb.from("teams").select("id,name").in("id", teamIds),
        sb.from("team_members").select("team_id,player_id").in("team_id", teamIds),
      ]);
      (a.data ?? []).forEach((x: any) => (tn[x.id] = x.name));
      (b.data ?? []).forEach((x: any) => { (mem[x.team_id] ??= []).push(x.player_id); pids.push(x.player_id); });
    }
    const pf: Record<string, Prof> = {};
    pids = [...new Set(pids)];
    if (pids.length) {
      const { data } = await sb.from("profiles").select("id,display_name,player_code,avatar_path").in("id", pids);
      (data ?? []).forEach((p: any) => (pf[p.id] = p));
    }
    setEntries(list); setTeams(tn); setMembers(mem); setProfs(pf);
  }, [t.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);

  const taken = useMemo(() => {
    const s = new Set<string>();
    entries.forEach((e) => e.player_id && s.add(e.player_id));
    Object.values(members).forEach((m) => m.forEach((p) => s.add(p)));
    return s;
  }, [entries, members]);

  const run = async (p: PromiseLike<{ error: any }>, ok?: string) => {
    const { error } = await p;
    setMsg(error ? { kind: "error", text: error.message } : ok ? { kind: "ok", text: ok } : null);
    if (!error) load();
    return !error;
  };

  const addPlayer = (p: Prof) => run(sb.from("tournament_entries").insert({ tournament_id: t.id, entry_type: "player", player_id: p.id }), `${p.display_name} added.`);

  async function createTeam(e: React.FormEvent) {
    e.preventDefault();
    if (teamName.trim().length < 2) return setMsg({ kind: "error", text: "Team name must be at least 2 characters." });
    const { data, error } = await sb.from("teams").insert({ tournament_id: t.id, name: teamName.trim() }).select("id").single();
    if (error) return setMsg({ kind: "error", text: error.message });
    const ok = await run(sb.from("tournament_entries").insert({ tournament_id: t.id, entry_type: "team", team_id: data.id }), "Team created.");
    if (!ok) await sb.from("teams").delete().eq("id", data.id);
    else { setTeamName(""); setAddingFor(data.id); }
  }

  const addMember = (teamId: string, p: Prof) =>
    run(sb.from("team_members").insert({ team_id: teamId, tournament_id: t.id, player_id: p.id }), `${p.display_name} added to the team.`);
  const removeMember = (teamId: string, pid: string) =>
    run(sb.from("team_members").delete().eq("team_id", teamId).eq("player_id", pid));
  const toggle = (e: any) =>
    run(sb.from("tournament_entries").update({ status: e.status === "active" ? "withdrawn" : "active" }).eq("id", e.id));
  const remove = async (e: any) => {
    if (!confirm("Remove this entry? If it already has matches, withdraw it instead.")) return;
    if (e.team_id) await run(sb.from("teams").delete().eq("id", e.team_id), "Team removed.");
    else await run(sb.from("tournament_entries").delete().eq("id", e.id), "Entry removed.");
  };

  const active = entries.filter((e) => e.status === "active").length;
  const size = t.team_size as number | null;

  return (
    <div className="space-y-5">
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <p className="text-sm text-muted">
        {active} active {solo ? "players" : "teams"}{t.max_entries ? ` / max ${t.max_entries}` : ""}.
        {t.structure === "groups_knockout" && " Group assignment arrives together with the bracket generator."}
      </p>

      {solo ? (
        <div className="cw-panel space-y-3 p-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-gold">Add player</h3>
          <PlayerSearch taken={taken} onPick={addPlayer} />
        </div>
      ) : (
        <form onSubmit={createTeam} className="cw-panel space-y-3 p-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-gold">Create team</h3>
          <div className="flex gap-2">
            <input value={teamName} maxLength={40} onChange={(e) => setTeamName(e.target.value)} placeholder="Team name" className={inputCls} />
            <button type="submit" className="cw-btn-gold shrink-0 px-4 text-xs font-bold uppercase">Create</button>
          </div>
        </form>
      )}

      {entries.length === 0 ? (
        <EmptyState text="No entries yet." />
      ) : (
        <div className="space-y-3">
          {entries.map((e) => {
            const mem = e.team_id ? members[e.team_id] ?? [] : [];
            const p = e.player_id ? profs[e.player_id] : null;
            return (
              <div key={e.id} className={`cw-panel space-y-3 p-4 ${e.status === "withdrawn" ? "opacity-60" : ""}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    {p && <Avatar path={p.avatar_path} name={p.display_name} size={36} />}
                    <div className="min-w-0">
                      <p className="truncate font-bold">{p ? p.display_name : teams[e.team_id] ?? "Team"}</p>
                      <p className="text-xs text-muted">
                        {p ? p.player_code : `${mem.length}${size ? `/${size}` : ""} players`}
                        {e.status === "withdrawn" ? " · withdrawn" : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {e.team_id && (
                      <button onClick={() => setAddingFor(addingFor === e.team_id ? null : e.team_id)} className="cw-btn-ghost px-3 py-1.5 text-xs font-bold uppercase">Add player</button>
                    )}
                    <button onClick={() => toggle(e)} className="cw-btn-ghost px-3 py-1.5 text-xs font-bold uppercase">{e.status === "active" ? "Withdraw" : "Restore"}</button>
                    <button onClick={() => remove(e)} className="cw-btn-ghost px-3 py-1.5 text-xs font-bold uppercase text-live">Remove</button>
                  </div>
                </div>
                {e.team_id && (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {mem.map((pid) => (
                        <span key={pid} className="flex items-center gap-2 bg-elevated px-2 py-1 text-xs">
                          {profs[pid]?.display_name ?? "Player"}
                          <button onClick={() => removeMember(e.team_id, pid)} aria-label="Remove player" className="text-live">×</button>
                        </span>
                      ))}
                    </div>
                    {addingFor === e.team_id && <PlayerSearch taken={taken} onPick={(pr) => addMember(e.team_id, pr)} />}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}