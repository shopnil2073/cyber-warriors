import React from "react";
import Link from "next/link";

export function SectionTitle({ title, href, cta = "View all" }: { title: string; href?: string; cta?: string }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <h2 className="font-display text-3xl font-bold uppercase tracking-wide">
        <span className="cw-gold-text">{title}</span>
      </h2>
      {href && (
        <Link href={href} className="text-xs font-bold uppercase tracking-widest text-gold hover:underline">
          {cta} →
        </Link>
      )}
    </div>
  );
}

export function EmptyState({ text }: { text: string }) {
  return <div className="cw-panel p-8 text-center text-sm text-muted">{text}</div>;
}

export function Badge({
  tone = "muted", children, pulse = false,
}: { tone?: "gold" | "live" | "win" | "muted"; children: React.ReactNode; pulse?: boolean }) {
  const cls = { gold: "text-gold", live: "text-red-500", win: "text-emerald-500", muted: "text-muted" }[tone];
  return (
    <span
      className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow-[inset_0_0_0_1px_currentColor] ${cls} ${
        pulse ? "animate-pulse" : ""
      }`}
    >
      {children}
    </span>
  );
}