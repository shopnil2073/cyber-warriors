"use client";

import React, { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "../../../lib/cw/browser";
import { EmptyState } from "../../ui/Section";
import { Notice } from "../../ui/auth-ui";
import EvidenceLinks from "../EvidenceLinks";

const REASON: Record<string, string> = {
  no_start_before_deadline: "Opponent did not start before the deadline",
  rule_violation: "Opponent violated a rule",
};
const ask = (label: string) => {
  const v = window.prompt(`${label} (min 3 characters)`);
  return v && v.trim().length >= 3 ? v.trim() : null;
};

export default function AutoWinTab() {
  const sb = supabaseBrowser();
  const [reqs, setReqs] = useState<any[] | null>(null);
  const [fx, setFx] = useState<Record<string, any>>({});
  const [names, setNames] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    const { data } = await sb.from("auto_win_requests").select("*").eq("status", "pending").order("created_at");
    const list = data ?? [];
    const f: Record<string, any> = {};
    const nm: Record<string, string> = {};
    if (list.length) {
      const { data: ms } = await sb.from("fixtures_view").select("*").in("match_id", [...new Set(list.map((r: any) => r.match_id))]);
      (ms ?? []).forEach((m: any) => (f[m.match_id] = m));
      const { data: pf } = await sb.from("profiles").select("id,display_name").in("id", [...new Set(list.map((r: any) => r.requested_by))]);
      (pf ?? []).forEach((p: any) => (nm[p.id] = p.display_name));
    }
    setFx(f); setNames(nm); setReqs(list);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);

  async function decide(r: any, approve: boolean) {
    const reason = ask(approve ? "Reason for approving" : "Reason for rejecting");
    if (!reason) return;
    const { error } = await sb.rpc("decide_auto_win", {
      p_request_id: r.id, p_approve: approve, p_reason: reason, p_awarded_side: approve ? r.requester_side : null,
    });
    setMsg(error ? { kind: "error", text: error.message } : { kind: "ok", text: approve ? "Auto Win approved (1–0 recorded)." : "Request rejected." });
    if (!error) load();
  }

  if (!reqs) return <p className="text-sm text-muted">Loading...</p>;
  if (reqs.length === 0) return <EmptyState text="No Auto Win requests are waiting." />;

  return (
    <div className="space-y-4">
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {reqs.map((r) => {
        const m = fx[r.match_id];
        if (!m) return null;
        const who = r.requester_side === "A" ? m.name_a : m.name_b;
        return (
          <div key={r.id} className="cw-panel space-y-3 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
              {m.tournament_name} · {m.stage_label ?? `Round ${m.round_no}`}{m.leg > 1 ? ` · Leg ${m.leg}` : ""}
            </p>
            <p className="font-display text-xl font-bold uppercase">{m.name_a} <span className="text-muted">vs</span> {m.name_b}</p>
            <p className="text-sm"><span className="font-bold text-gold">{who}</span> ({names[r.requested_by]}) claims an Auto Win: {REASON[r.reason_type]}.</p>
            <p className="text-sm text-muted">“{r.description}”</p>
            {m.start_deadline && <p className="text-xs text-muted">Start deadline: {new Date(m.start_deadline).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })}</p>}
            <EvidenceLinks paths={r.evidence_paths ?? []} />
            <div className="flex gap-2">
              <button onClick={() => decide(r, true)} className="cw-btn-gold px-4 py-2 text-xs font-bold uppercase">Approve (1–0)</button>
              <button onClick={() => decide(r, false)} className="cw-btn-ghost px-4 py-2 text-xs font-bold uppercase text-live">Reject</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}