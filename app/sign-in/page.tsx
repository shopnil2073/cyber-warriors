"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/cw/browser";
import { safeNext } from "@/lib/cw/nav";
import { useAuth } from "@/providers";
import { AuthShell, Field, Notice, inputCls } from "@/components/ui/auth-ui";
import PwInput from "@/components/ui/PwInput";

export default function SignInPage() {
  const { user, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [unconfirmed, setUnconfirmed] = useState(false);

  const nextPath = () => safeNext(new URLSearchParams(window.location.search).get("next"));

  useEffect(() => {
    if (!loading && user) window.location.replace(nextPath());
  }, [loading, user]);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("error") === "link") {
      setError("That link is invalid or has expired. Please try again.");
    }
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setUnconfirmed(false);
    setBusy(true);
    const { error: err } = await supabaseBrowser().auth.signInWithPassword({ email: email.trim(), password });
    if (err) {
      if (/not confirmed/i.test(err.message)) {
        setUnconfirmed(true);
        setError("Please confirm your email first. Check your inbox.");
      } else if (/invalid login/i.test(err.message)) {
        setError("Invalid email or password.");
      } else {
        setError(err.message);
      }
      setBusy(false);
      return;
    }
    window.location.assign(nextPath());
  }

  async function resend() {
    const { error: err } = await supabaseBrowser().auth.resend({
      type: "signup",
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/complete-profile` },
    });
    if (err) setError(err.message);
    else setInfo("Confirmation email sent again.");
  }

  return (
    <AuthShell title="Welcome Back" subtitle="Sign in to your Cyber Warriors account">
      {error && <Notice kind="error">{error}</Notice>}
      {info && <Notice kind="ok">{info}</Notice>}
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Email" required>
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Password" required>
          <PwInput required autoComplete="current-password" value={password} onChange={setPassword} show={showPw} onToggle={() => setShowPw((v) => !v)} />
        </Field>
        <button type="submit" disabled={busy} className="cw-btn-gold w-full py-3 disabled:opacity-60">
          {busy ? "Signing in..." : "Sign In"}
        </button>
      </form>
      {unconfirmed && (
        <button type="button" onClick={resend} className="cw-btn-ghost mt-3 w-full">Resend confirmation email</button>
      )}
      <div className="mt-5 flex justify-between text-sm">
        <Link href="/reset-password" className="font-semibold text-muted hover:text-gold">Forgot password?</Link>
        <Link href="/register" className="font-semibold text-gold hover:underline">Create account</Link>
      </div>
    </AuthShell>
  );
}