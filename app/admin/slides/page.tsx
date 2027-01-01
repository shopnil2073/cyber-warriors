"use client";

import React, { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "../../lib/cw/browser";
import { useAuth } from "../../providers";
import { storageUrl } from "../../lib/cw/format";
import { Notice, inputCls } from "../../components/ui/auth-ui";
import { EmptyState, SectionTitle } from "../../components/ui/Section";

const MAX = 11;
const TYPES = ["image/jpeg", "image/png", "image/webp"];
const DESK = { ratio: 16 / 9, label: "Desktop / laptop image", rec: "16:9 (wide), 1920 × 1080 px" };
const MOB = { ratio: 1, label: "Mobile image", rec: "1:1 (square), 1080 × 1080 px" };

function extOf(f: File) { return f.type === "image/png" ? "png" : f.type === "image/webp" ? "webp" : "jpg"; }

async function uploadHero(file: File, kind: "desktop" | "mobile") {
  const path = `slides/${kind}-${crypto.randomUUID()}.${extOf(file)}`;
  const { error } = await supabaseBrowser().storage.from("hero").upload(path, file, { contentType: file.type });
  if (error) throw error;
  return path;
}

function problem(f: File): string | null {
  if (!TYPES.includes(f.type)) return "Use a JPG, PNG or WebP image.";
  if (f.size > 8 * 1024 * 1024) return "The image must be under 8 MB.";
  return null;
}

// returns a warning (not an error) when the shape differs from the recommended ratio
function ratioWarning(f: File, target: number, rec: string): Promise<string> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(f);
    const im = new window.Image();
    im.onload = () => {
      const r = im.naturalWidth / im.naturalHeight;
      URL.revokeObjectURL(url);
      resolve(Math.abs(r - target) / target > 0.08
        ? `This image is ${im.naturalWidth}×${im.naturalHeight}. The best size is ${rec}. It will still show fully, with soft edges.`
        : "");
    };
    im.onerror = () => { URL.revokeObjectURL(url); resolve(""); };
    im.src = url;
  });
}

const fileCls = "block text-sm text-muted file:mr-3 file:border-0 file:bg-elevated file:px-3 file:py-2 file:font-bold file:text-gold";

/* ---------- one slot (desktop or mobile) ---------- */
function Slot({ kind, src, onPick, onRemove }: {
  kind: typeof DESK; src: string | null; onPick: (f: File) => void; onRemove?: () => void;
}) {
  const [warn, setWarn] = useState("");
  const wide = kind === DESK;
  return (
    <div className="space-y-2">
      <p className="text-[11px] font-bold uppercase tracking-widest text-gold">{kind.label}</p>
      <p className="text-[11px] text-muted">Best: {kind.rec}</p>
      <div className={`relative overflow-hidden bg-elevated shadow-[inset_0_0_0_1px_var(--line)] ${wide ? "aspect-video w-full max-w-xs" : "aspect-square w-40"}`}>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="absolute inset-0 grid place-items-center px-2 text-center text-[11px] text-muted">{wide ? "No desktop image" : "Not set (phones will use the desktop image)"}</span>
        )}
      </div>
      <input type="file" accept={TYPES.join(",")} className={fileCls}
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          setWarn(await ratioWarning(f, kind.ratio, kind.rec));
          onPick(f);
        }} />
      {warn && <p className="text-[11px] font-semibold text-gold">{warn}</p>}
      {src && onRemove && <button type="button" onClick={onRemove} className="cw-btn-ghost px-3 py-1.5 text-[11px] font-bold uppercase text-live">Remove mobile image</button>}
    </div>
  );
}

/* ---------- existing slide ---------- */
function SlideRow({ s, first, last, onMove, onChanged, onMsg }: {
  s: any; first: boolean; last: boolean; onMove: (d: -1 | 1) => void; onChanged: () => void; onMsg: (k: "ok" | "error", t: string) => void;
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

  async function replace(kind: "desktop" | "mobile", f: File) {
    const bad = problem(f);
    if (bad) return onMsg("error", bad);
    try {
      const path = await uploadHero(f, kind);
      const col = kind === "desktop" ? "image_path" : "mobile_image_path";
      const old = kind === "desktop" ? s.image_path : s.mobile_image_path;
      const { error } = await sb.from("hero_slides").update({ [col]: path }).eq("id", s.id);
      if (error) { await sb.storage.from("hero").remove([path]); throw error; }
      if (old) await sb.storage.from("hero").remove([old]);
      onMsg("ok", `${kind === "desktop" ? "Desktop" : "Mobile"} image updated.`);
      onChanged();
    } catch (e: any) { onMsg("error", e?.message ?? "Upload failed."); }
  }

  async function removeMobile() {
    const { error } = await sb.from("hero_slides").update({ mobile_image_path: null }).eq("id", s.id);
    if (error) return onMsg("error", error.message);
    if (s.mobile_image_path) await sb.storage.from("hero").remove([s.mobile_image_path]);
    onChanged();
  }

  async function del() {
    if (!confirm("Delete this slide?")) return;
    const { error } = await sb.from("hero_slides").delete().eq("id", s.id);
    if (error) return onMsg("error", error.message);
    await sb.storage.from("hero").remove([s.image_path, ...(s.mobile_image_path ? [s.mobile_image_path] : [])]);
    onChanged();
  }

  return (
    <div className="cw-panel space-y-4 p-4">
      <div className="grid gap-5 md:grid-cols-[1fr_auto]">
        <Slot kind={DESK} src={storageUrl("hero", s.image_path)} onPick={(f) => replace("desktop", f)} />
        <Slot kind={MOB} src={storageUrl("hero", s.mobile_image_path)} onPick={(f) => replace("mobile", f)} onRemove={s.mobile_image_path ? removeMobile : undefined} />
      </div>
      <div className="grid gap-2 md:grid-cols-2">
        <input value={v.title} maxLength={120} placeholder="Title (optional)" className={inputCls} onChange={(e) => setV({ ...v, title: e.target.value })} />
        <input value={v.subtitle} maxLength={200} placeholder="Subtitle (optional)" className={inputCls} onChange={(e) => setV({ ...v, subtitle: e.target.value })} />
        <input value={v.link} placeholder="Link: /event/my-tournament or https://..." className={`${inputCls} md:col-span-2`} onChange={(e) => setV({ ...v, link: e.target.value })} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="mr-auto flex items-center gap-2 text-sm"><input type="checkbox" checked={v.on} onChange={(e) => setV({ ...v, on: e.target.checked })} /> Show on the home page</label>
        <button onClick={save} className="cw-btn-gold px-4 py-2 text-xs font-bold uppercase">Save</button>
        <button disabled={first} onClick={() => onMove(-1)} className="cw-btn-ghost px-3 py-2 text-xs font-bold uppercase disabled:opacity-40">↑ Up</button>
        <button disabled={last} onClick={() => onMove(1)} className="cw-btn-ghost px-3 py-2 text-xs font-bold uppercase disabled:opacity-40">↓ Down</button>
        <button onClick={del} className="cw-btn-ghost px-3 py-2 text-xs font-bold uppercase text-live">Delete</button>
      </div>
    </div>
  );
}

/* ---------- page ---------- */
export default function AdminSlides() {
  const { can, loading } = useAuth();
  const sb = supabaseBrowser();
  const [slides, setSlides] = useState<any[] | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [newDesk, setNewDesk] = useState<File | null>(null);
  const [newMob, setNewMob] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const load = useCallback(async () => {
    const { data } = await sb.from("hero_slides").select("*").order("sort_order").order("created_at");
    setSlides(data ?? []);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);

  const preview = (f: File | null) => (f ? URL.createObjectURL(f) : null);

  async function add() {
    if (!newDesk) return setMsg({ kind: "error", text: "Choose the desktop image first." });
    if ((slides?.length ?? 0) >= MAX) return setMsg({ kind: "error", text: `You can have at most ${MAX} slides.` });
    for (const f of [newDesk, newMob]) {
      const bad = f && problem(f);
      if (bad) return setMsg({ kind: "error", text: bad });
    }
    setBusy(true);
    let dp: string | null = null, mp: string | null = null;
    try {
      dp = await uploadHero(newDesk, "desktop");
      mp = newMob ? await uploadHero(newMob, "mobile") : null;
      const next = Math.max(0, ...(slides ?? []).map((s) => s.sort_order)) + 1;
      const { error } = await sb.from("hero_slides").insert({ image_path: dp, mobile_image_path: mp, sort_order: next });
      if (error) throw error;
      setMsg({ kind: "ok", text: "Slide added." });
      setNewDesk(null); setNewMob(null); setFormKey((k) => k + 1);
      load();
    } catch (e: any) {
      await sb.storage.from("hero").remove([dp, mp].filter(Boolean) as string[]);
      setMsg({ kind: "error", text: e?.message ?? "Upload failed." });
    }
    setBusy(false);
  }

  async function move(i: number, d: -1 | 1) {
    const arr = [...slides!];
    const j = i + d;
    if (!arr[j]) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    await Promise.all(arr.map((x, k) => (x.sort_order !== k ? sb.from("hero_slides").update({ sort_order: k }).eq("id", x.id) : null)));
    load();
  }

  if (loading) return null;
  if (!can("dashboard")) return <p className="text-sm text-muted">You do not have access to home slides.</p>;

  const count = slides?.length ?? 0;
  return (
    <div className="space-y-5">
      <SectionTitle title="Home slides" />
      <div className="cw-panel space-y-1 p-4 text-sm">
        <p><b className="text-gold">Desktop / laptop image:</b> 16:9 (wide), <b>1920 × 1080 px</b></p>
        <p><b className="text-gold">Mobile image:</b> 1:1 (square), <b>1080 × 1080 px</b> (optional. Without it, phones show the desktop image).</p>
        <p className="text-muted">JPG, PNG or WebP, max 8 MB each. Up to {MAX} slides ({count} / {MAX} used). The slider changes every 4 seconds and repeats from the first slide.</p>
      </div>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}

      <div key={formKey} className="cw-panel space-y-4 p-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-gold">Add a new slide</h3>
        <div className="grid gap-5 md:grid-cols-[1fr_auto]">
          <Slot kind={DESK} src={preview(newDesk)} onPick={setNewDesk} />
          <Slot kind={MOB} src={preview(newMob)} onPick={setNewMob} onRemove={newMob ? () => setNewMob(null) : undefined} />
        </div>
        <button onClick={add} disabled={busy || count >= MAX} className="cw-btn-gold px-5 py-2.5 text-xs font-bold uppercase disabled:opacity-50">
          {busy ? "Uploading..." : "Add slide"}
        </button>
        {count >= MAX && <p className="text-xs text-live">The limit of {MAX} slides is reached. Delete one to add another.</p>}
      </div>

      {!slides ? <p className="text-sm text-muted">Loading...</p> : slides.length === 0 ? (
        <EmptyState text="No slides yet. The home page shows the club logo until you add one." />
      ) : (
        <div className="space-y-4">
          {slides.map((s, i) => (
            <SlideRow key={`${s.id}-${s.updated_at}`} s={s} first={i === 0} last={i === slides.length - 1}
              onMove={(d) => move(i, d)} onChanged={load} onMsg={(kind, text) => setMsg({ kind, text })} />
          ))}
        </div>
      )}
    </div>
  );
}