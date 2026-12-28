"use client";

import React, { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "../../../lib/cw/browser";
import { fmtDate, fmtTime } from "../../../lib/cw/format";
import Avatar from "../../ui/Avatar";
import { Notice } from "../../ui/auth-ui";
import { EmptyState } from "../../ui/Section";

export default function RequestsTab({ t }: { t: any }) {
  const sb = supabaseBrowser();
  const [pending, setPending] = useState<any[] | null>(null);
  const [waiting, setWaiting] = useState<any[]>([]);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const team = t.format !== "solo";

  const load = useCallback(async () => {
    const { data } = await sb.from("tournament_join_requests").select("*").eq("tournament_id", t.id)
      .in("status", ["pending", "approved"]).order("created_at");
    const list = data ?? [];
    const ids = [...new Set(list.map((r: any) => r.player_id))];
    const pf: Record<string, any> = {};
    if (ids.length) {
      const { data: p } = await sb.from("profiles").select("id,display_name,player_code,avatar_path").in("id", ids);
      (p ?? []).forEach((x: any) => (pf[x.id] = x));
    }
    const withP = list.map((r: any) => ({ ...r, p: pf[r.player_id] }));
    setPending(withP.filter((r: any) => r.status === "pending"));
    if (team) {
      const { data: tm } = await sb.from("team_members").select("player_id").eq("tournament_id", t.id);
      const inTeam = new Set((tm ?? []).map((x: any) => x.player_id));
      setWaiting(withP.filter((r: any) => r.status === "approved" && !inTeam.has(r.player_id)));
    }
  }, [t.id, team]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);

  async function decide(r: any, approve: boolean) {
    let reason: string | null = null;
    if (!approve) {
      reason = window.prompt("Reason for rejecting (min 3 characters)");
      if (!reason || reason.trim().length < 3) return;
    }
    const { error } = await sb.rpc("decide_join_request", { p_request: r.id, p_approve: approve, p_reason: reason });
    setMsg(error ? { kind: "error", text: error.message } : { kind: "ok", text: approve ? "Approved." : "Rejected." });
    load();
  }

  if (!pending) return <p className="text-sm text-muted">Loading...</p>;

  const row = (r: any, actions?: React.ReactNode) => (
    <div key={r.id} className="cw-panel flex flex-wrap items-center justify-between gap-3 p-3">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar path={r.p?.avatar_path} name={r.p?.display_name} size={36} />
        <div className="min-w-0 text-sm">
          <p className="truncate font-bold">{r.p?.display_name ?? "Player"} <span className="font-normal text-muted">{r.p?.player_code}</span></p>
          <p className="text-xs text-muted">{fmtDate(r.created_at)} {fmtTime(r.created_at)}{r.note ? ` · “${r.note}”` : ""}</p>
        </div>
      </div>
      {actions}
    </div>
  );

  return (
    <div className="space-y-5">
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <p className="text-xs text-muted">
        {team ? "Approving puts the player in the approved list. Then place them in a team in the Entries & Teams tab." : "Approving adds the player as an active entry automatically."}
        {t.status !== "open" && " Registration is closed (status is not open), so players cannot send new requests."}
      </p>
      {pending.length === 0 ? <EmptyState text="No pending requests." /> : pending.map((r) => row(r, (
        <div className="flex gap-2">
          <button onClick={() => decide(r, true)} className="cw-btn-gold px-4 py-2 text-xs font-bold uppercase">Approve</button>
          <button onClick={() => decide(r, false)} className="cw-btn-ghost px-4 py-2 text-xs font-bold uppercase text-live">Reject</button>
        </div>
      )))}
      {team && waiting.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-widest text-gold">Approved, waiting for a team</h3>
          {waiting.map((r) => row(r))}
        </div>
      )}
    </div>
  );
}