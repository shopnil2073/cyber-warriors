"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/cw/browser";
import { AuthShell, Field, Notice, inputCls } from "@/components/ui/auth-ui";

export default function NewPasswordPage() {
  const [ready, setReady] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    supabaseBrowser().auth.getSession().then(({ data }) => setReady(!!data.session));
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 8) return setError("The password must be at least 8 characters.");
    if (password !== confirm) return setError("The passwords do not match.");
    setBusy(true);
    const { error: err } = await supabaseBrowser().auth.updateUser({ password });
    setBusy(false);
    if (err) return setError(err.message);
    setDone(true);
    setTimeout(() => window.location.assign("/"), 1500);
  }

  if (ready === null) return <AuthShell title="New Password"><p className="text-center text-sm text-muted">Loading...</p></AuthShell>;
  if (!ready) {
    return (
      <AuthShell title="Link Expired">
        <Notice kind="error">This reset link is invalid or has expired.</Notice>
        <Link href="/reset-password" className="cw-btn-gold w-full">Request a new link</Link>
      </AuthShell>
    );
  }
  return (
    <AuthShell title="New Password" subtitle="Choose a new password for your account">
      {done ? (
        <Notice kind="ok">Password updated. Redirecting...</Notice>
      ) : (
        <>
          {error && <Notice kind="error">{error}</Notice>}
          <form onSubmit={onSubmit} className="space-y-4">
            <Field label="New password" hint="At least 8 characters" required>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className={inputCls} />
            </Field>
            <Field label="Confirm password" required>
              <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" className={inputCls} />
            </Field>
            <button type="submit" disabled={busy} className="cw-btn-gold w-full py-3 disabled:opacity-60">
              {busy ? "Saving..." : "Save Password"}
            </button>
          </form>
        </>
      )}
    </AuthShell>
  );
}