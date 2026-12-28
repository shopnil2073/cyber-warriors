"use client";

import React, { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/cw/browser";
import { publicUrl } from "@/lib/cw/storage";
import { resizeToWebp } from "@/lib/cw/image";
import { safeNext } from "@/lib/cw/nav";
import { isValidStoredWhatsApp } from "@/lib/cw/phone";
import { useAuth } from "@/providers";
import { AuthShell, Field, Notice, inputCls } from "@/components/ui/auth-ui";

const empty = { display_name: "", konami_uid: "", device: "", city: "", facebook_url: "", whatsapp: "", discord: "", is_public: true };

export default function CompleteProfilePage() {
  const { user, loading, refresh } = useAuth();
  const supabase = supabaseBrowser();
  const [f, setF] = useState(empty);
  const [avatarPath, setAvatarPath] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  useEffect(() => {
    if (loading || !user) return;
    (async () => {
      const read = () =>
        supabase.from("profiles").select("display_name, konami_uid, device, city, avatar_path").eq("id", user.id).maybeSingle();
      let { data: p } = await read();
      if (!p) {
        await supabase.rpc("ensure_profile");
        ({ data: p } = await read());
      }
      const { data: c } = await supabase
        .from("profile_contacts").select("facebook_url, whatsapp, discord, is_public").eq("user_id", user.id).maybeSingle();
      setF({
        display_name: p?.display_name ?? "", konami_uid: p?.konami_uid ?? "", device: p?.device ?? "", city: p?.city ?? "",
        facebook_url: c?.facebook_url ?? "", whatsapp: c?.whatsapp ?? "", discord: c?.discord ?? "", is_public: c?.is_public ?? true,
      });
      setAvatarPath(p?.avatar_path ?? null);
      setReady(true);
    })();
  }, [loading, user]);

  function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    if (!picked) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(picked.type)) return setError("Use a JPG, PNG or WebP image.");
    if (picked.size > 8 * 1024 * 1024) return setError("The image must be smaller than 8 MB.");
    setError("");
    setFile(picked);
    setPreview(URL.createObjectURL(picked));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setError("");
    if (f.display_name.trim().length < 2) return setError("Enter your name.");
    if (f.konami_uid.trim().length < 3) return setError("Enter your Konami UID.");
    if (f.device.trim().length < 2) return setError("Enter your gaming device.");
    if (!/^https?:\/\//i.test(f.facebook_url.trim())) return setError("Enter your Facebook profile link (https://...).");
    if (f.whatsapp.trim() && !isValidStoredWhatsApp(f.whatsapp.trim())) return setError("WhatsApp must look like +8801XXXXXXXXX (10 digits after +880, no 0 right after the code).");
    if (!file && !avatarPath) return setError("Upload your profile photo.");

    setBusy(true);
    try {
      let newPath = avatarPath;
      if (file) {
        const blob = await resizeToWebp(file);
        const path = `${user.id}/${Date.now()}.webp`;
        const up = await supabase.storage.from("avatars").upload(path, blob, { contentType: "image/webp", upsert: false });
        if (up.error) throw up.error;
        newPath = path;
      }
      const a = await supabase
        .from("profiles")
        .update({
          display_name: f.display_name.trim(), konami_uid: f.konami_uid.trim(), device: f.device.trim(),
          city: f.city.trim() || null, avatar_path: newPath,
        })
        .eq("id", user.id)
        .select("id");
      if (a.error) throw a.error;
      if (!a.data?.length) throw new Error("Your profile could not be saved. Please sign out and in again.");
      const b = await supabase
        .from("profile_contacts")
        .update({
          facebook_url: f.facebook_url.trim() || null, whatsapp: f.whatsapp.trim() || null,
          discord: f.discord.trim() || null, is_public: f.is_public,
        })
        .eq("user_id", user.id)
        .select("user_id");
      if (b.error) throw b.error;
      if (file && avatarPath && avatarPath !== newPath) await supabase.storage.from("avatars").remove([avatarPath]);
      await refresh();
      window.location.assign(safeNext(new URLSearchParams(window.location.search).get("next"), "/profile"));
    } catch (err: any) {
      setError(err?.message ?? "Something went wrong.");
      setBusy(false);
    }
  }

  if (loading || !ready) return <AuthShell title="Your Profile"><p className="text-center text-sm text-muted">Loading...</p></AuthShell>;

  const shown = preview ?? publicUrl("avatars", avatarPath);
  return (
    <AuthShell title="Your Profile" subtitle="Complete your details to enter tournaments">
      {error && <Notice kind="error">{error}</Notice>}
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="flex items-center gap-4">
          <span className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-full bg-elevated shadow-[inset_0_0_0_2px_var(--gold)]">
            {shown ? <img src={shown} alt="" className="h-full w-full object-cover" /> : <span className="text-xs text-muted">Photo</span>}
          </span>
          <Field label="Profile photo" hint="JPG, PNG or WebP. It is cropped to a square." required>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} className="block w-full text-sm text-muted file:mr-3 file:border-0 file:bg-elevated file:px-3 file:py-2 file:font-bold file:text-gold" />
          </Field>
        </div>
        <Field label="Full name" required><input value={f.display_name} onChange={set("display_name")} className={inputCls} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Konami UID" required><input value={f.konami_uid} onChange={set("konami_uid")} className={inputCls} /></Field>
          <Field label="Gaming device" required><input value={f.device} onChange={set("device")} className={inputCls} /></Field>
        </div>
        <Field label="City / district"><input value={f.city} onChange={set("city")} className={inputCls} /></Field>
        <Field label="Facebook profile link" required><input value={f.facebook_url} onChange={set("facebook_url")} className={inputCls} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="WhatsApp" hint="Format: +8801XXXXXXXXX. নাম্বারের কান্ট্রি কোড +880-এর পরে শুরুর ০ দেবেন না।"><input value={f.whatsapp} onChange={set("whatsapp")} inputMode="tel" className={inputCls} /></Field>
          <Field label="Discord"><input value={f.discord} onChange={set("discord")} className={inputCls} /></Field>
        </div>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={f.is_public} onChange={(e) => setF((p) => ({ ...p, is_public: e.target.checked }))} className="accent-[var(--gold)]" />
          Show my contact links on my public profile
        </label>
        <button type="submit" disabled={busy} className="cw-btn-gold w-full py-3 disabled:opacity-60">
          {busy ? "Saving..." : "Save Profile"}
        </button>
      </form>
    </AuthShell>
  );
}