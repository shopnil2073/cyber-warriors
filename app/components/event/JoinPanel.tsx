"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "../../lib/cw/browser";
import { useAuth } from "../../providers";
import { Notice } from "../ui/auth-ui";

type T = { id: string; slug: string; status: string; format: string };

export default function JoinPanel({ t }: { t: T }) {
  const { user, profile, loading } = useAuth();
  const [st, setSt] = useState<{ inside: boolean; req: any } | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const team = t.format !== "solo";

  const load = useCallback(async () => {
    if (!user) return;
    const sb = supabaseBrowser();
    const [e, tm, rq] = await Promise.all([
      sb.from("tournament_entries").select("id").eq("tournament_id", t.id).eq("player_id", user.id).eq("status", "active").limit(1),
      sb.from("team_members").select("player_id").eq("tournament_id", t.id).eq("player_id", user.id).limit(1),
      sb.from("tournament_join_requests").select("id,status,decision_reason")
        .eq("tournament_id", t.id).eq("player_id", user.id).order("created_at", { ascending: false }).limit(1),
    ]);
    setSt({ inside: (e.data?.length ?? 0) + (tm.data?.length ?? 0) > 0, req: rq.data?.[0] ?? null });
  }, [user, t.id]);
  useEffect(() => { load(); }, [load]);

  if (loading) return null;

  if (!user) {
    return t.status === "open" ? (
      <div className="cw-panel flex flex-wrap items-center justify-between gap-3 p-4">
        <p className="text-sm">Registration is open. Sign in to join this tournament.</p>
        <Link href={`/sign-in?next=/event/${t.slug}`} className="cw-btn-gold px-5 py-2 text-xs font-bold uppercase">Sign in</Link>
      </div>
    ) : null;
  }
  if (!st) return null;

  async function act(p: PromiseLike<{ error: any }>, ok: string) {
    setBusy(true);
    const { error } = await p;
    setMsg(error ? { kind: "error", text: error.message } : { kind: "ok", text: ok });
    setBusy(false);
    load();
  }

  const sb = supabaseBrowser();
  let body: React.ReactNode = null;

  if (st.inside) {
    body = <p className="text-sm font-semibold text-gold">You are registered in this tournament.</p>;
  } else if (st.req?.status === "pending") {
    body = (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">Your request is waiting for admin approval.</p>
        <button disabled={busy} onClick={() => act(sb.rpc("cancel_join_request", { p_request: st.req.id }), "Request cancelled.")}
          className="cw-btn-ghost px-4 py-2 text-xs font-bold uppercase">Cancel request</button>
      </div>
    );
  } else if (st.req?.status === "approved") {
    body = <p className="text-sm font-semibold text-gold">Approved! An admin will place you in a team.</p>;
  } else if (t.status === "open") {
    body = (
      <div className="space-y-3">
        {st.req?.status === "rejected" && (
          <Notice kind="error">Your last request was rejected{st.req.decision_reason ? `: ${st.req.decision_reason}` : "."}</Notice>
        )}
        {!profile?.profile_completed ? (
          <p className="text-sm">Complete your profile first. <Link href="/complete-profile" className="text-gold underline">Complete profile</Link></p>
        ) : (
          <>
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300}
              placeholder={team ? "Preferred partner or team name (optional)" : "Note for the admin (optional)"}
              className="h-11 w-full bg-elevated px-3 text-sm text-ink shadow-[inset_0_0_0_1px_var(--line)] outline-none" />
            <button disabled={busy} onClick={() => act(sb.rpc("request_join", { p_tournament: t.id, p_note: note || null }), "Request sent. Wait for admin approval.")}
              className="cw-btn-gold px-6 py-2.5 text-xs font-bold uppercase disabled:opacity-60">
              Request to join
            </button>
          </>
        )}
      </div>
    );
  } else {
    return null;
  }

  return (
    <div className="cw-panel space-y-3 p-4">
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {body}
    </div>
  );
}