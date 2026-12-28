export type SideP = { id: string; name: string };
export type SidePlayers = { A: SideP[]; B: SideP[] };

// Players on each side of the given fixtures_view rows (solo = 1 player, team = its members)
export async function loadSidePlayers(sb: any, matches: any[]): Promise<Record<string, SidePlayers>> {
  const out: Record<string, SidePlayers> = {};
  const eIds = [...new Set(matches.flatMap((m) => [m.entry_a_id, m.entry_b_id]).filter(Boolean))];
  if (!eIds.length) {
    matches.forEach((m) => (out[m.match_id] = { A: [], B: [] }));
    return out;
  }
  const { data: en } = await sb.from("entry_display").select("entry_id,player_id,team_id,name").in("entry_id", eIds);
  const entries: Record<string, any> = {};
  (en ?? []).forEach((e: any) => (entries[e.entry_id] = e));
  const teamIds = [...new Set((en ?? []).map((e: any) => e.team_id).filter(Boolean))];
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
  const of = (entryId: string): SideP[] => {
    const e = entries[entryId];
    if (!e) return [];
    if (e.player_id) return [{ id: e.player_id, name: e.name }];
    return (members[e.team_id] ?? []).map((pid) => ({ id: pid, name: names[pid] ?? "Player" }));
  };
  matches.forEach((m) => (out[m.match_id] = { A: of(m.entry_a_id), B: of(m.entry_b_id) }));
  return out;
}