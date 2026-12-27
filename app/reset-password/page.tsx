"use client";

import React, { useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/cw/browser";
import { AuthShell, Field, Notice, inputCls } from "@/components/ui/auth-ui";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const { error: err } = await supabaseBrowser().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password/update`,
    });
    setBusy(false);
    if (err && !/rate|limit|seconds/i.test(err.message)) return setError(err.message);
    if (err) return setError("Please wait a minute before asking for another link.");
    setSent(true);
  }

  return (
    <AuthShell title="Reset Password" subtitle="We will email you a secure link">
      {sent ? (
        <Notice kind="ok">If this email has an account, a reset link is on its way. Check your inbox.</Notice>
      ) : (
        <>
          {error && <Notice kind="error">{error}</Notice>}
          <form onSubmit={onSubmit} className="space-y-4">
            <Field label="Email" required>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={inputCls} />
            </Field>
            <button type="submit" disabled={busy} className="cw-btn-gold w-full py-3 disabled:opacity-60">
              {busy ? "Sending..." : "Send Reset Link"}
            </button>
          </form>
        </>
      )}
      <p className="mt-5 text-center text-sm">
        <Link href="/sign-in" className="font-semibold text-gold hover:underline">Back to Sign In</Link>
      </p>
    </AuthShell>
  );
}