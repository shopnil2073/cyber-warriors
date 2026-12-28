"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "../../../lib/cw/browser";
import { METHOD_LABEL } from "../../../lib/cw/labels";
import { storageUrl } from "../../../lib/cw/format";
import { Field, Notice, inputCls } from "../../ui/auth-ui";

const nul = (v: string) => (v.trim() === "" ? null : v.trim());

export default function SettingsTab({ t, reload }: { t: any; reload: () => void }) {
  const router = useRouter();
  const sb = supabaseBrowser();
  const [f, setF] = useState({
    name: t.name, description: t.description ?? "", prize_text: t.prize_text ?? "",
    start_date: t.start_date ?? "", end_date: t.end_date ?? "", max_entries: t.max_entries ?? "",
    evidence_required: t.evidence_required, knockout_method: t.knockout_method ?? "",
  });
  const [status, setStatus] = useState(t.status);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f, v: any) => setF((p) => ({ ...p, [k]: v }));
  const done = (error: any, ok: string) => {
    setBusy(false);
    if (error) setMsg({ kind: "error", text: error.message });
    else { setMsg({ kind: "ok", text: ok }); reload(); }
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const patch: any = {
      name: f.name.trim(), description: nul(String(f.description)), prize_text: nul(String(f.prize_text)),
      start_date: nul(String(f.start_date)), end_date: nul(String(f.end_date)),
      max_entries: f.max_entries === "" ? null : Number(f.max_entries), evidence_required: f.evidence_required,
    };
    if (t.knockout_method) patch.knockout_method = f.knockout_method;
    const { error } = await sb.from("tournaments").update(patch).eq("id", t.id);
    done(error, "Saved.");
  }

  async function changeStatus() {
    if (status === "completed" && !confirm("Mark this tournament as completed?")) return;
    setBusy(true);
    const { error } = await sb.from("tournaments").update({ status }).eq("id", t.id);
    done(error, "Status updated.");
  }

  async function uploadBanner(file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return setMsg({ kind: "error", text: "Banner must be JPG, PNG or WebP." });
    if (file.size > 5 * 1024 * 1024) return setMsg({ kind: "error", text: "Banner must be under 5 MB." });
    setBusy(true);
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `${t.id}/banner-${Date.now()}.${ext}`;
    const up = await sb.storage.from("tournaments").upload(path, file, { contentType: file.type });
    if (up.error) return done(up.error, "");
    const { error } = await sb.from("tournaments").update({ banner_path: path }).eq("id", t.id);
    done(error, "Banner updated.");
  }

  async function remove() {
    if (!confirm("Delete this draft tournament permanently?")) return;
    const { error } = await sb.from("tournaments").delete().eq("id", t.id);
    if (error) return setMsg({ kind: "error", text: error.message });
    router.push("/admin/tournaments");
  }

  const banner = storageUrl("tournaments", t.banner_path);

  return (
    <div className="space-y-5">
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}

      <div className="cw-panel space-y-3 p-5">
        <h3 className="text-xs font-bold uppercase tracking-widest text-gold">Status</h3>
        <p className="text-xs text-muted">Draft is hidden from the public. Completion is always changed manually.</p>
        <div className="flex flex-wrap gap-2">
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputCls} max-w-52`}>
            {["draft", "open", "live", "completed", "archived"].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={changeStatus} disabled={busy || status === t.status} className="cw-btn-gold px-4 py-2 text-xs font-bold uppercase disabled:opacity-50">Update status</button>
        </div>
      </div>

      <form onSubmit={save} className="cw-panel grid gap-4 p-5 sm:grid-cols-2">
        <h3 className="text-xs font-bold uppercase tracking-widest text-gold sm:col-span-2">Details</h3>
        <Field label="Name"><input value={f.name} maxLength={100} className={inputCls} onChange={(e) => set("name", e.target.value)} /></Field>
        <Field label="Prize"><input value={f.prize_text} maxLength={300} className={inputCls} onChange={(e) => set("prize_text", e.target.value)} /></Field>
        <Field label="Start date"><input type="date" value={f.start_date} className={inputCls} onChange={(e) => set("start_date", e.target.value)} /></Field>
        <Field label="End date"><input type="date" value={f.end_date} className={inputCls} onChange={(e) => set("end_date", e.target.value)} /></Field>
        <Field label="Max entries"><input type="number" min={2} value={f.max_entries} className={inputCls} onChange={(e) => set("max_entries", e.target.value)} /></Field>
        {t.knockout_method && (
          <Field label="Knockout winner method" hint="Locked once ties exist.">
            <select value={f.knockout_method} className={inputCls} onChange={(e) => set("knockout_method", e.target.value)}>
              {Object.entries(METHOD_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
        )}
        <div className="sm:col-span-2">
          <Field label="Description"><textarea rows={4} value={f.description} maxLength={2000} className={inputCls} onChange={(e) => set("description", e.target.value)} /></Field>
        </div>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" checked={f.evidence_required} onChange={(e) => set("evidence_required", e.target.checked)} />
          Require screenshot evidence for every result
        </label>
        <button type="submit" disabled={busy} className="cw-btn-gold px-5 py-2.5 text-xs font-bold uppercase disabled:opacity-60 sm:col-span-2">Save changes</button>
      </form>

      <div className="cw-panel space-y-3 p-5">
        <h3 className="text-xs font-bold uppercase tracking-widest text-gold">Banner</h3>
        {banner && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={banner} alt="" className="aspect-[16/6] w-full max-w-xl object-cover" />
        )}
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => uploadBanner(e.target.files?.[0])}
          className="block text-sm text-muted file:mr-3 file:border-0 file:bg-elevated file:px-3 file:py-2 file:font-bold file:text-gold" />
      </div>

      {t.status === "draft" && (
        <button onClick={remove} className="cw-btn-ghost px-4 py-2 text-xs font-bold uppercase text-live">Delete draft</button>
      )}
    </div>
  );
}