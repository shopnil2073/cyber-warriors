import React from "react";

export function EyeIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export default function ViewBadge({ n }: { n: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted" title="Views">
      <EyeIcon className="h-3.5 w-3.5 text-gold" />
      {n.toLocaleString("en-US")}
    </span>
  );
}