"use client";

import React, { useEffect, useState } from "react";
import { supabaseBrowser } from "../../lib/cw/browser";
import { useAuth } from "../../providers";
import { Field, Notice, inputCls } from "../../components/ui/auth-ui";
import { SectionTitle } from "../../components/ui/Section";

const okUrl = (v: string) => v.trim() === "" || /^https:\/\//.test(v.trim());

export default function AdminSettings() {
  const { can, loading } = useAuth();
  const sb = supabaseBrowser();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [f, setF] = useState({
    club_name: "", club_location: "", facebook_page: "", facebook_group: "", discord: "", news_per_page: "12",
  });
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    sb.from("site_settings").select("key,value").then(({ data }) => {
      const m: Record<string, any> = {};
      (data ?? []).forEach((r: any) => (m[r.key] = r.value));
      setF({
        club_name: m.club_name ?? "", club_location: m.club_location ?? "",
        facebook_page: m.social_links?.facebook_page ?? "", facebook_group: m.social_links?.facebook_group ?? "",
        discord: m.social_links?.discord ?? "", news_per_page: String(m.news_per_page ?? 12),
      });
      setReady(true);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const name = f.club_name.trim();
    if (name.length < 3 || name.length > 60) return setMsg({ kind: "error", text: "Club name must be 3 to 60 characters." });
    if (f.club_location.length > 60) return setMsg({ kind: "error", text: "Location must be at most 60 characters." });
    for (const [k, v] of [["Facebook page", f.facebook_page], ["Facebook group", f.facebook_group], ["Discord", f.discord]]) {
      if (!okUrl(v)) return setMsg({ kind: "error", text: `${k} link must start with https://` });
    }
    const per = Number(f.news_per_page);
    if (!Number.isInteger(per) || per < 4 || per > 48) return setMsg({ kind: "error", text: "News per page must be between 4 and 48." });

    setBusy(true);
    const nul = (v: string) => (v.trim() === "" ? null : v.trim());
    const now = new Date().toISOString();
    const { error } = await sb.from("site_settings").upsert([
      { key: "club_name", value: name, updated_at: now },
      { key: "club_location", value: f.club_location.trim(), updated_at: now },
      { key: "social_links", value: { facebook_page: nul(f.facebook_page), facebook_group: nul(f.facebook_group), discord: nul(f.discord) }, updated_at: now },
      { key: "news_per_page", value: per, updated_at: now },
    ], { onConflict: "key" });
    setBusy(false);
    setMsg(error ? { kind: "error", text: error.message } : { kind: "ok", text: "Settings saved. Reload the site to see the footer change." });
  }

  if (loading) return null;
  if (!can("dashboard")) return <p className="text-sm text-muted">You do not have access to site settings.</p>;
  if (!ready) return <p className="text-sm text-muted">Loading...</p>;

  return (
    <form onSubmit={save} className="space-y-5">
      <SectionTitle title="Site Settings" />
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <div className="cw-panel grid gap-4 p-5 sm:grid-cols-2">
        <Field label="Club name" required><input value={f.club_name} maxLength={60} className={inputCls} onChange={(e) => set("club_name", e.target.value)} /></Field>
        <Field label="Location"><input value={f.club_location} maxLength={60} className={inputCls} onChange={(e) => set("club_location", e.target.value)} /></Field>
        <Field label="Facebook page" hint="https://..."><input value={f.facebook_page} className={inputCls} onChange={(e) => set("facebook_page", e.target.value)} /></Field>
        <Field label="Facebook group" hint="https://..."><input value={f.facebook_group} className={inputCls} onChange={(e) => set("facebook_group", e.target.value)} /></Field>
        <Field label="Discord invite" hint="https://..."><input value={f.discord} className={inputCls} onChange={(e) => set("discord", e.target.value)} /></Field>
        <Field label="News articles per page" hint="4 to 48">
          <input type="number" min={4} max={48} value={f.news_per_page} className={inputCls} onChange={(e) => set("news_per_page", e.target.value)} />
        </Field>
      </div>
      <button type="submit" disabled={busy} className="cw-btn-gold px-6 py-2.5 text-sm font-bold uppercase disabled:opacity-60">
        {busy ? "Saving..." : "Save settings"}
      </button>
    </form>
  );
}