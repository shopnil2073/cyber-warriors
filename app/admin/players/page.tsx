"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "../../lib/cw/browser";
import { useAuth } from "../../providers";
import { cleanSearch } from "../../lib/cw/format";
import Avatar from "../../components/ui/Avatar";
import { Badge, EmptyState, SectionTitle } from "../../components/ui/Section";
import { Field, Notice, inputCls } from "../../components/ui/auth-ui";

const PAGE = 40;
const nul = (v: string) => (v.trim() === "" ? null : v.trim());

function Detail({ p, onClose, onSaved }: { p: any; onClose: () => void; onSaved: () => void }) {
  const sb = supabaseBrowser();
  const [f, setF] = useState({ display_name: p.display_name, konami_uid: p.konami_uid ?? "", device: p.device ?? "", city: p.city ?? "" });
  const [c, setC] = useState<any>(undefined);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    sb.from("profile_contacts").select("*").eq("user_id", p.id).maybeSingle().then(({ data }) => setC(data ?? null));
  }, [p.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await sb.from("profiles").update({
      display_name: f.display_name.trim(), konami_uid: nul(f.konami_uid), device: nul(f.device), city: nul(f.city),
    }).eq("id", p.id);
    setMsg(error ? { kind: "error", text: error.message } : { kind: "ok", text: "Player updated." });
    if (!error) onSaved();
  }
  async function removeAvatar() {
    if (!confirm("Remove this player's photo? They will have to upload a new one.")) return;
    const { error } = await sb.from("profiles").update({ avatar_path: null }).eq("id", p.id);
    setMsg(error ? { kind: "error", text: error.message } : { kind: "ok", text: "Photo removed." });
    if (!error) onSaved();
  }

  return (
    <div className="cw-panel space-y-4 p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar path={p.avatar_path} name={p.display_name} size={56} ring />
          <div>
            <p className="font-bold">{p.display_name}</p>
            <p className="text-xs text-muted">{p.player_code}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/players/${p.player_code}`} className="cw-btn-ghost px-3 py-1.5 text-xs font-bold uppercase">Public page</Link>
          <button onClick={onClose} className="cw-btn-ghost px-3 py-1.5 text-xs font-bold uppercase">Close</button>
        </div>
      </div>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
        <Field label="Name"><input value={f.display_name} maxLength={40} className={inputCls} onChange={(e) => set("display_name", e.target.value)} /></Field>
        <Field label="Konami UID"><input value={f.konami_uid} maxLength={40} className={inputCls} onChange={(e) => set("konami_uid", e.target.value)} /></Field>
        <Field label="Device"><input value={f.device} maxLength={40} className={inputCls} onChange={(e) => set("device", e.target.value)} /></Field>
        <Field label="City"><input value={f.city} maxLength={60} className={inputCls} onChange={(e) => set("city", e.target.value)} /></Field>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <button type="submit" className="cw-btn-gold px-5 py-2.5 text-xs font-bold uppercase">Save</button>
          {p.avatar_path && <button type="button" onClick={removeAvatar} className="cw-btn-ghost px-5 py-2.5 text-xs font-bold uppercase text-live">Remove photo</button>}
        </div>
      </form>
      <div className="space-y-1 border-t border-current/10 pt-3 text-sm">
        <p className="text-[11px] font-bold uppercase tracking-widest text-gold">Contact</p>
        {c === undefined ? <p className="text-muted">Loading...</p> : !c ? <p className="text-muted">No contact details.</p> : (
          <>
            <p>Facebook: {c.facebook_url ? <a href={c.facebook_url} target="_blank" rel="noopener noreferrer" className="text-gold underline">{c.facebook_url}</a> : "—"}</p>
            <p>WhatsApp: {c.whatsapp ?? "—"}</p>
            <p>Discord: {c.discord ?? "—"}</p>
            <p className="text-xs text-muted">{c.is_public ? "Shown on the public profile" : "Hidden from the public profile"}</p>
          </>
        )}
      </div>
    </div>
  );
}

export default function AdminPlayers() {
  const { can, loading } = useAuth();
  const sb = supabaseBrowser();
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<any[] | null>(null);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<Record<string, { rating: number; matches: number }>>({});
  const [sel, setSel] = useState<any>(null);

  const load = useCallback(async () => {
    let query = sb.from("profiles")
      .select("id,player_code,display_name,konami_uid,device,city,avatar_path,created_at,profile_completed", { count: "exact" })
      .order("created_at", { ascending: false }).range(page * PAGE, page * PAGE + PAGE - 1);
    if (term) query = query.or(`display_name.ilike.*${term}*,player_code.ilike.*${term}*,konami_uid.ilike.*${term}*,city.ilike.*${term}*`);
    const { data, count } = await query;
    const list = data ?? [];
    const ids = list.map((x: any) => x.id);
    const st: Record<string, { rating: number; matches: number }> = {};
    if (ids.length) {
      const [r, s] = await Promise.all([
        sb.from("player_ratings").select("player_id,rating").in("player_id", ids),
        sb.from("player_stats").select("player_id,matches").in("player_id", ids),
      ]);
      (r.data ?? []).forEach((x: any) => (st[x.player_id] = { rating: Number(x.rating), matches: 0 }));
      (s.data ?? []).forEach((x: any) => (st[x.player_id] = { rating: st[x.player_id]?.rating ?? 0, matches: x.matches }));
    }
    setRows(list); setTotal(count ?? 0); setStats(st);
  }, [page, term]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);

  async function exportCsv() {
    const { data: all } = await sb.from("profiles")
      .select("id,player_code,display_name,konami_uid,device,city,created_at").order("created_at").limit(5000);
    const { data: ct } = await sb.from("profile_contacts").select("user_id,facebook_url,whatsapp,discord").limit(5000);
    const cm: Record<string, any> = {};
    (ct ?? []).forEach((x: any) => (cm[x.user_id] = x));
    const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [["Code", "Name", "Konami UID", "Device", "City", "Facebook", "WhatsApp", "Discord", "Joined"].map(esc).join(",")];
    (all ?? []).forEach((p: any) => {
      const c = cm[p.id] ?? {};
      lines.push([p.player_code, p.display_name, p.konami_uid, p.device, p.city, c.facebook_url, c.whatsapp, c.discord, p.created_at?.slice(0, 10)].map(esc).join(","));
    });
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `players-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  if (loading) return null;
  if (!can("players")) return <p className="text-sm text-muted">You do not have the Players permission.</p>;

  const pages = Math.max(1, Math.ceil(total / PAGE));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTitle title={`Players (${total})`} />
        <button onClick={exportCsv} className="cw-btn-ghost mb-4 px-4 py-2 text-xs font-bold uppercase">Export CSV</button>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); setPage(0); setTerm(cleanSearch(q)); }} className="flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, code, Konami UID or city" className={inputCls} />
        <button type="submit" className="cw-btn-gold shrink-0 px-5 text-xs font-bold uppercase">Search</button>
      </form>

      {sel && <Detail key={sel.id} p={sel} onClose={() => setSel(null)} onSaved={load} />}

      {!rows ? <p className="text-sm text-muted">Loading...</p> : rows.length === 0 ? <EmptyState text="No players found." /> : (
        <div className="cw-panel overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-current/10 text-left text-[11px] uppercase tracking-wider text-muted">
                <th className="px-3 py-2.5">Player</th><th className="px-3 py-2.5">Konami UID</th>
                <th className="px-3 py-2.5">Device · City</th>
                <th className="px-2 py-2.5 text-right">Rating</th><th className="px-2 py-2.5 text-right">Matches</th>
                <th className="px-3 py-2.5">Profile</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} onClick={() => setSel(p)} className={`cursor-pointer border-b border-current/5 hover:bg-current/5 ${sel?.id === p.id ? "bg-gold/5" : ""}`}>
                  <td className="px-3 py-2">
                    <span className="flex items-center gap-2.5">
                      <Avatar path={p.avatar_path} name={p.display_name} size={30} />
                      <span><span className="block font-medium">{p.display_name}</span><span className="block text-[11px] text-muted">{p.player_code}</span></span>
                    </span>
                  </td>
                  <td className="px-3 py-2">{p.konami_uid ?? "—"}</td>
                  <td className="px-3 py-2">{[p.device, p.city].filter(Boolean).join(" · ") || "—"}</td>
                  <td className="px-2 py-2 text-right font-bold text-gold">{Math.round(stats[p.id]?.rating ?? 0)}</td>
                  <td className="px-2 py-2 text-right">{stats[p.id]?.matches ?? 0}</td>
                  <td className="px-3 py-2">{p.profile_completed ? <Badge tone="win">Complete</Badge> : <Badge>Incomplete</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-center gap-4 text-sm">
          <button disabled={page === 0} onClick={() => setPage(page - 1)} className="cw-btn-ghost px-4 py-2 text-xs font-bold uppercase disabled:opacity-40">← Prev</button>
          <span className="text-muted">Page {page + 1} of {pages}</span>
          <button disabled={page + 1 >= pages} onClick={() => setPage(page + 1)} className="cw-btn-ghost px-4 py-2 text-xs font-bold uppercase disabled:opacity-40">Next →</button>
        </div>
      )}
    </div>
  );
}