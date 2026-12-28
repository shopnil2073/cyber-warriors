"use client";

import React from "react";
import Logo from "./Logo";

export const inputCls =
  "w-full bg-elevated px-3 py-2.5 text-sm text-ink placeholder:text-muted shadow-[inset_0_0_0_1px_var(--line)] outline-none transition focus:shadow-[inset_0_0_0_1px_var(--gold)]";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-lg items-center px-4 py-10">
      <div className="cw-panel w-full p-6 sm:p-8">
        <Logo className="mx-auto mb-3 h-14 w-auto" alt="" />
        <h1 className="text-center font-display text-3xl font-bold uppercase tracking-wide">
          <span className="cw-gold-text">{title}</span>
        </h1>
        {subtitle && <p className="mt-1 text-center text-sm text-muted">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}

export function Field({
  label, hint, required, children,
}: { label: string; hint?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted">
        {label}
        {required && <span className="text-gold"> *</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function Notice({ kind, children }: { kind: "error" | "ok" | "info"; children: React.ReactNode }) {
  const color = kind === "error" ? "text-live" : kind === "ok" ? "text-win" : "text-gold";
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={`mb-4 px-3 py-2 text-sm font-semibold shadow-[inset_0_0_0_1px_currentColor] ${color}`}
    >
      {children}
    </div>
  );
}