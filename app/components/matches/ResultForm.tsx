"use client";

import React, { useEffect, useState } from "react";
import { supabaseBrowser } from "../../lib/cw/browser";
import { Field, Notice, inputCls } from "../ui/auth-ui";

export type SidePlayers = { A: { id: string; name: string }[]; B: { id: string; name: string }[] };

const num = (v: string) => (v.trim() === "" ? null : Number(v));

async function uploadEvidence(matchId: string, userId: string, files: File[]) {
  const sb = supabaseBrowser();
  const paths: string[] = [];
  for (const [i, f] of files.entries()) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) throw new Error("Screenshots must be JPG, PNG or WebP.");
    if (f.size > 5 * 1024 * 1024) throw new Error("Each screenshot must be smaller than 5 MB.");
    const ext = f.type === "image/png" ? "png" : f.type === "image/webp" ? "webp" : "jpg";
    const path = `${matchId}/${userId}/${Date.now()}-${i}.${ext}`;
    const up = await sb.storage.from("result-evidence").upload(path, f, { contentType: f.type });
    if (up.error) throw up.error;
    paths.push(path);
  }
  return paths;
}

function EvidencePicker({ onPick, required }: { onPick: (f: File[]) => void; required?: boolean }) {
  return (
    <Field label="Screenshots" hint="Up to 3 images, 5 MB each." required={required}>
      <input type="file" multiple accept="image/jpeg,image/png,image/webp"
        onChange={(e) => onPick(Array.from(e.target.files ?? []).slice(0, 3))}
        className="block w-full text-sm text-muted file:mr-3 file:border-0 file:bg-elevated file:px-3 file:py-2 file:font-bold file:text-gold" />
    </Field>
  );
}

export function ResultForm({
  m, userId, players, evidenceRequired, onDone,
}: { m: any; userId: string; players: SidePlayers; evidenceRequired: boolean; onDone: () => void }) {
  const [s, setS] = useState({ ra: "", rb: "", ea: "", eb: "", pa: "", pb: "", note: "", motm: "" });
  const [goals, setGoals] = useState<Record<string, string>>({});
  const [fb, setFb] = useState("");
  const [groupUrl, setGroupUrl] = useState<string | null>(null);
  // Duo, 4-Man, 6-Man, Bid: always. Solo: knockout rounds only (the database enforces the same rule)
  const needFb = m.format ? m.format !== "solo" || m.stage === "knockout" : m.stage === "knockout";
  useEffect(() => {
    supabaseBrowser().from("site_settings").select("value").eq("key", "social_links").maybeSingle()
      .then(({ data }) => setGroupUrl(data?.value?.facebook_group ?? null));
  }, []);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof s) => (e: React.ChangeEvent<any>) => setS((p) => ({ ...p, [k]: e.target.value }));

  const decisive = m.stage === "knockout" && m.leg >= 3;
  const team = players.A.length > 1 || players.B.length > 1;
  const ra = num(s.ra), rb = num(s.rb), ea = num(s.ea), eb = num(s.eb);
  const showEt = decisive && ra != null && rb != null && ra === rb;
  const showPen = showEt && ea != null && eb != null && ra! + ea === rb! + eb;
  const all = [...players.A, ...players.B];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (ra == null || rb == null) return setError("Enter both regulation scores.");
    if (showEt && (ea == null || eb == null)) return setError("Enter both extra-time scores (0 if none).");
    const pa = num(s.pa), pb = num(s.pb);
    if (showPen && (pa == null || pb == null)) return setError("Enter both penalty scores.");
    const totalA = ra + (showEt ? ea! : 0), totalB = rb + (showEt ? eb! : 0);

    let playerGoals: { player_id: string; goals: number }[] | null = null;
    if (team) {
      playerGoals = all.map((p) => ({ player_id: p.id, goals: Number(goals[p.id] || 0) }));
      const sum = (list: typeof players.A) => list.reduce((t, p) => t + Number(goals[p.id] || 0), 0);
      if (sum(players.A) !== totalA || sum(players.B) !== totalB)
        return setError(`Player goals must add up to the team score (${totalA} – ${totalB}).`);
    }
    if (evidenceRequired && files.length === 0) return setError("Screenshot evidence is required.");
    const link = fb.trim();
    if (needFb && !link) return setError("Paste the Facebook group post link where you posted the screenshot.");
    if (link && !/^https:\/\/(www\.|m\.|web\.|mbasic\.)?(facebook|fb)\.com\/\S+$/i.test(link)) return setError("Enter a valid Facebook post link (https://www.facebook.com/...).");

    setBusy(true);
    try {
      const evidence = files.length ? await uploadEvidence(m.match_id, userId, files) : [];
      const { error: err } = await supabaseBrowser().rpc("submit_result_fb", {
        p_match_id: m.match_id,
        p_reg_a: ra, p_reg_b: rb,
        p_et_a: showEt ? ea : null, p_et_b: showEt ? eb : null,
        p_pen_a: showPen ? pa : null, p_pen_b: showPen ? pb : null,
        p_motm_suggestion: s.motm || null,
        p_player_goals: playerGoals,
        p_evidence: evidence,
        p_note: s.note.trim() || null,
        p_fb_link: fb.trim() || null,
      });
      if (err) throw err;
      onDone();
    } catch (er: any) {
      setError(er?.message ?? "Could not submit the result.");
      setBusy(false);
    }
  }

  const score = (k: "ra" | "rb" | "ea" | "eb" | "pa" | "pb", label: string) => (
    <Field label={label}>
      <input type="number" min={0} max={99} inputMode="numeric" value={s[k]} onChange={set(k)} className={inputCls} />
    </Field>
  );

  return (
    <form onSubmit={submit} className="cw-panel space-y-4 p-4">
      <h4 className="font-display text-xl font-bold uppercase text-gold">Submit result</h4>
      {error && <Notice kind="error">{error}</Notice>}
      <div className="grid grid-cols-2 gap-3">
        {score("ra", m.name_a ?? "Side A")}
        {score("rb", m.name_b ?? "Side B")}
      </div>
      {showEt && <div className="grid grid-cols-2 gap-3">{score("ea", "Extra time A")}{score("eb", "Extra time B")}</div>}
      {showPen && <div className="grid grid-cols-2 gap-3">{score("pa", "Penalties A")}{score("pb", "Penalties B")}</div>}
      {team && (
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Goals per player</p>
          <div className="grid grid-cols-2 gap-3">
            {all.map((p) => (
              <Field key={p.id} label={p.name}>
                <input type="number" min={0} max={99} inputMode="numeric" value={goals[p.id] ?? ""}
                  onChange={(e) => setGoals((g) => ({ ...g, [p.id]: e.target.value }))} className={inputCls} />
              </Field>
            ))}
          </div>
        </div>
      )}
      <Field label="Man of the Match (suggestion)">
        <select value={s.motm} onChange={set("motm")} className={inputCls}>
          <option value="">No suggestion</option>
          {all.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </Field>
      <EvidencePicker onPick={setFiles} required={evidenceRequired} />
      <Field label="Facebook group post link" required={needFb} hint="Post your result screenshot in the club Facebook group, then paste the link of that post here.">
        <input value={fb} onChange={(e) => setFb(e.target.value)} placeholder="https://www.facebook.com/groups/..." maxLength={500} className={inputCls} />
      </Field>
      {groupUrl && (
        <a href={groupUrl} target="_blank" rel="noopener noreferrer" className="cw-btn-ghost inline-block px-4 py-2 text-xs font-bold uppercase">Open the Facebook group ↗</a>
      )}
      <Field label="Note (optional)"><input value={s.note} onChange={set("note")} maxLength={500} className={inputCls} /></Field>
      <button type="submit" disabled={busy} className="cw-btn-gold w-full py-2.5 text-sm font-bold uppercase disabled:opacity-60">
        {busy ? "Submitting..." : "Submit for approval"}
      </button>
    </form>
  );
}

export function AutoWinForm({ m, userId, onDone }: { m: any; userId: string; onDone: () => void }) {
  const [reason, setReason] = useState("no_start_before_deadline");
  const [desc, setDesc] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (desc.trim().length < 10) return setError("Describe what happened (at least 10 characters).");
    setBusy(true);
    try {
      const evidence = files.length ? await uploadEvidence(m.match_id, userId, files) : [];
      const { error: err } = await supabaseBrowser().rpc("request_auto_win", {
        p_match_id: m.match_id, p_reason_type: reason, p_description: desc.trim(), p_evidence: evidence,
      });
      if (err) throw err;
      onDone();
    } catch (er: any) {
      setError(er?.message ?? "Could not send the request.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="cw-panel space-y-4 p-4">
      <h4 className="font-display text-xl font-bold uppercase text-gold">Request Auto Win</h4>
      <p className="text-xs text-muted">An admin reviews every request. Nothing is awarded automatically.</p>
      {error && <Notice kind="error">{error}</Notice>}
      <Field label="Reason">
        <select value={reason} onChange={(e) => setReason(e.target.value)} className={inputCls}>
          <option value="no_start_before_deadline">Opponent did not start the match before the deadline</option>
          <option value="rule_violation">Opponent violated a rule</option>
        </select>
      </Field>
      <Field label="What happened?" required>
        <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={4} maxLength={1000} className={inputCls} />
      </Field>
      <EvidencePicker onPick={setFiles} />
      <button type="submit" disabled={busy} className="cw-btn-gold w-full py-2.5 text-sm font-bold uppercase disabled:opacity-60">
        {busy ? "Sending..." : "Send request"}
      </button>
    </form>
  );
}