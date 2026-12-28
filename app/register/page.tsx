"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/cw/browser";
import { useAuth } from "@/providers";
import { AuthShell, Field, Notice, inputCls } from "@/components/ui/auth-ui";
import PwInput from "@/components/ui/PwInput";
import { checkWhatsApp } from "@/lib/cw/phone";

const CODES = ["+880", "+91", "+92", "+977", "+94", "+971", "+966", "+60", "+65", "+44", "+1"];

export default function RegisterPage() {
  const { user, loading } = useAuth();
  const [f, setF] = useState({
    name: "", email: "", password: "", confirm: "", konami: "", device: "", city: "", facebook: "", code: "+880", whatsapp: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  useEffect(() => {
    if (!loading && user) window.location.replace("/complete-profile");
  }, [loading, user]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const name = f.name.trim();
    const wc = checkWhatsApp(f.code, f.whatsapp);
    const waFull = wc.full;
    if (name.length < 2 || name.length > 60) return setError("Enter your full name (2 to 60 characters).");
    if (f.password.length < 8) return setError("The password must be at least 8 characters.");
    if (f.password !== f.confirm) return setError("The passwords do not match.");
    if (f.konami.trim().length < 3) return setError("Enter your Konami UID.");
    if (f.device.trim().length < 2) return setError("Enter your gaming device.");
    if (!/^https?:\/\//i.test(f.facebook.trim())) return setError("Enter your Facebook profile link (starting with https://).");
    if (!wc.ok) return setError(wc.error ?? "The WhatsApp number is not valid.");

    setBusy(true);
    const { data, error: err } = await supabaseBrowser().auth.signUp({
      email: f.email.trim(),
      password: f.password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/complete-profile`,
        data: {
          display_name: name,
          konami_uid: f.konami.trim(),
          device: f.device.trim(),
          city: f.city.trim(),
          facebook_url: f.facebook.trim(),
          whatsapp: waFull,
        },
      },
    });
    setBusy(false);
    if (err) return setError(/already/i.test(err.message) ? "This email is already registered. Sign in or reset your password." : err.message);
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      return setError("This email is already registered. Sign in or reset your password.");
    }
    if (data.session) return window.location.assign("/complete-profile");
    setDone(true);
  }

  if (done) {
    return (
      <AuthShell title="Check Your Email">
        <Notice kind="ok">We sent a confirmation link to {f.email.trim()}. Open it to finish: you will then upload your profile photo.</Notice>
        <Link href="/sign-in" className="cw-btn-ghost w-full">Back to Sign In</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Join The Club" subtitle="Create your Cyber Warriors account">
      {error && <Notice kind="error">{error}</Notice>}
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Full name" required><input value={f.name} onChange={set("name")} autoComplete="name" className={inputCls} /></Field>
        <Field label="Email" required><input type="email" value={f.email} onChange={set("email")} autoComplete="email" className={inputCls} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" hint="At least 8 characters" required>
            <PwInput value={f.password} onChange={(v) => setF((p) => ({ ...p, password: v }))} show={showPw} onToggle={() => setShowPw((v) => !v)} autoComplete="new-password" />
          </Field>
          <Field label="Confirm password" required>
            <PwInput value={f.confirm} onChange={(v) => setF((p) => ({ ...p, confirm: v }))} show={showPw} autoComplete="new-password" />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Konami UID" required><input value={f.konami} onChange={set("konami")} className={inputCls} /></Field>
          <Field label="Gaming device" required><input value={f.device} onChange={set("device")} placeholder="PS5, Android..." className={inputCls} /></Field>
        </div>
        <Field label="City / district"><input value={f.city} onChange={set("city")} className={inputCls} /></Field>
        <Field label="Facebook profile link" required>
          <input value={f.facebook} onChange={set("facebook")} placeholder="https://www.facebook.com/..." className={inputCls} />
        </Field>
        <Field label="WhatsApp (optional)" hint={f.code === "+880" ? "নাম্বারের কান্ট্রি কোড এ ০ থাকায় আপনার নাম্বারের শুরুর ০ বাদ দিয়ে নাম্বারটি লিখুন।" : undefined}>
          <div className="flex gap-2">
            <select value={f.code} onChange={set("code")} className={inputCls + " w-28"}>
              {CODES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input
              value={f.whatsapp}
              onChange={(e) => {
                let v = e.target.value.replace(/\D/g, "");
                if (f.code === "+880") v = v.replace(/^0+/, "").slice(0, 10);
                setF((p) => ({ ...p, whatsapp: v }));
              }}
              inputMode="numeric" maxLength={15} placeholder={f.code === "+880" ? "1XXXXXXXXX" : ""} className={inputCls}
            />
          </div>
        </Field>
        <button type="submit" disabled={busy} className="cw-btn-gold w-full py-3 disabled:opacity-60">
          {busy ? "Creating account..." : "Create Account"}
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-muted">
        Already a member? <Link href="/sign-in" className="font-semibold text-gold hover:underline">Sign in</Link>
      </p>
    </AuthShell>
  );
}