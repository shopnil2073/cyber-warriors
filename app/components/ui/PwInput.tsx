"use client";

import React from "react";
import { inputCls } from "./auth-ui";

const Eye = ({ off }: { off?: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
    {off && <path d="M4 4l16 16" />}
  </svg>
);

// pass `onToggle` only on the field that should show the eye button
export default function PwInput({
  value, onChange, show, onToggle, autoComplete, required,
}: { value: string; onChange: (v: string) => void; show: boolean; onToggle?: () => void; autoComplete?: string; required?: boolean }) {
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"} required={required} autoComplete={autoComplete}
        value={value} onChange={(e) => onChange(e.target.value)}
        className={`${inputCls} ${onToggle ? "pr-11" : ""}`}
      />
      {onToggle && (
        <button type="button" onClick={onToggle} aria-label={show ? "Hide password" : "Show password"}
          className="absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center text-muted hover:text-gold">
          <Eye off={show} />
        </button>
      )}
    </div>
  );
}