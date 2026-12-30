"use client";

import React, { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "../../lib/cw/browser";
import { useAuth } from "../../providers";
import { storageUrl } from "../../lib/cw/format";
import { Notice, inputCls } from "../../components/ui/auth-ui";
import { EmptyState, SectionTitle } from "../../components/ui/Section";

function SlideRow({ s, first, last, onMove, onChanged, onMsg }: {
  s: any; first: boolean; last: boolean; onMove: (d: -1 | 1) => void; onChanged: () => void; onMsg: (kind: "ok" | "error", t: string) => void;
}) {
  const sb = supabaseBrowser();
  const [v, setV] = useState({ title: s.title ?? "", subtitle: s.subtitle ?? "", link: s.link_url ?? "", on: s.is_enabled });

  async function save() {
    const link = v.link.trim();
    if (link && !/^(\/|https:\/\/)/.test(link)) return onMsg("error", "The link must start with / or https://");
    const { error } = await sb.from("hero_slides").update({
      title: v.title.trim() || null, subtitle: v.subtitle.trim() || null, link_url: link || null, is_enabled: v.on,
    }).eq("id", s.id);
    error ? onMsg("error", error.message) : (onMsg("ok", "Slide saved."), onChanged());
  }
  async function del() {
    if (!confirm("Delete this slide?")) return;
    const { error } = await sb.from("hero_slides").delete().eq("id", s.id);
    if (error) return onMsg("error", error.message);
    await sb.storage.from("hero").remove([s.image_path]);
    onChanged();
  }

  return (
    <div className="cw-panel grid gap-3 p-3 md:grid-cols-[180px_1fr_auto]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={storageUrl("hero", s.image_path)!} alt="" className="aspect-[16/7] w-full object-cover md:w-[180px]" />
      <div className="space-y-2">
        <input value={v.title} maxLength={120} placeholder="Title (optional)" className={inputCls} onChange={(e) => setV({ ...v, title: e.target.value })} />
        <input value={v.subtitle} maxLength={200} placeholder="Subtitle (optional)" className={inputCls} onChange={(e) => setV({ ...v, subtitle: e.target.value })} />
        <input value={v.link} placeholder="Link: /event/my-tournament or https://..." className={inputCls} onChange={(e) => setV({ ...v, link: e.target.value })} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.on} onChange={(e) => setV({ ...v, on: e.target.checked })} /> Show on the home page</label>
      </div>
      <div className="flex gap-2 md:flex-col">
        <button onClick={save} className="cw-btn-gold px-3 py-2 text-xs font-bold uppercase">Save</button>
        <button disabled={first} onClick={() => onMove(-1)} className="cw-btn-ghost px-3 py-2 text-xs font-bold uppercase disabled:opacity-40">↑ Up</button>
        <button disabled={last} onClick={() => onMove(1)} className="cw-btn-ghost px-3 py-2 text-xs font-bold uppercase disabled:opacity-40">↓ Down</button>
        <button onClick={del} className="cw-btn-ghost px-3 py-2 text-xs font-bold uppercase text-live">Delete</button>
      </div>
    </div>
  );
}

export default function AdminSlides() {
  const { can, loading } = useAuth();
  const sb = supabaseBrowser();
  const [slides, setSlides] = useState<any[] | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    const { data } = await sb.from("hero_slides").select("*").order("sort_order").order("created_at");
    setSlides(data ?? []);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);

  async function add(file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return setMsg({ kind: "error", text: "Use a JPG, PNG or WebP image." });
    if (file.size > 8 * 1024 * 1024) return setMsg({ kind: "error", text: "The image must be under 8 MB." });
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `slides/${crypto.randomUUID()}.${ext}`;
    const up = await sb.storage.from("hero").upload(path, file, { contentType: file.type });
    if (up.error) return setMsg({ kind: "error", text: up.error.message });
    const next = Math.max(0, ...(slides ?? []).map((s) => s.sort_order)) + 1;
    const { error } = await sb.from("hero_slides").insert({ image_path: path, sort_order: next });
    if (error) {
      await sb.storage.from("hero").remove([path]);
      return setMsg({ kind: "error", text: error.message });
    }
    setMsg({ kind: "ok", text: "Slide added." });
    load();
  }

  async function move(i: number, d: -1 | 1) {
    const list = slides!;
    const a = list[i], b = list[i + d];
    if (!b) return;
    const sa = a.sort_order === b.sort_order ? a.sort_order + d : a.sort_order;
    await sb.from("hero_slides").update({ sort_order: b.sort_order === a.sort_order ? a.sort_order : b.sort_order }).eq("id", a.id);
    await sb.from("hero_slides").update({ sort_order: sa }).eq("id", b.id);
    load();
  }

  if (loading) return null;
  if (!can("dashboard")) return <p className="text-sm text-muted">You do not have access to home slides.</p>;

  return (
    <div className="space-y-4">
      <SectionTitle title="Home slides" />
      <p className="text-xs text-muted">Up to 9 slides. Best size: 1600 × 900 px (16:9). Keep the important part in the middle. On phones the whole image is shown. JPG, PNG or WebP, max 8 MB. Only enabled slides appear on the home page.</p>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { add(e.target.files?.[0]); e.target.value = ""; }}
        className="block text-sm text-muted file:mr-3 file:border-0 file:bg-elevated file:px-3 file:py-2 file:font-bold file:text-gold" />
      {!slides ? <p className="text-sm text-muted">Loading...</p> : slides.length === 0 ? <EmptyState text="No slides yet. The home page shows the club logo until you add one." /> : (
        <div className="space-y-3">
          {slides.map((s, i) => (
            <SlideRow key={`${s.id}-${s.updated_at}`} s={s} first={i === 0} last={i === slides.length - 1}
              onMove={(d) => move(i, d)} onChanged={load} onMsg={(kind, text) => setMsg({ kind, text })} />
          ))}
        </div>
      )}
    </div>
  );
}